import { Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';
import { Add, EditOutlined, EventAvailableOutlined, LockOutlined, MedicationOutlined } from '@mui/icons-material';
import { Detail, EmptyState, PageHeader, Panel, PersonAvatar, Tag } from '@/components/common/ui';
import { ExamCard } from '@/components/exam/ExamCard';
import { ImageGallery } from '@/components/imaging/ImageGallery';
import { AnamnesisTab } from '@/components/patient/AnamnesisTab';
import { ImportantNotes, MedicalAlert } from '@/components/patient/MedicalAlert';
import { PerioTab } from '@/components/patient/PerioTab';
import { TeethTab } from '@/components/patient/TeethTab';
import { canEditRecord, canViewRecord, doctorName } from '@/lib/access';
import { examDue, examPaid, examTotal, frequencyLabel, isTherapyActive, PAYMENT_STATUS, paymentStatus, therapyEnd } from '@/lib/dental';
import { age, fullName, longDate, money, shortDate } from '@/lib/format';
import { Link, useRouter } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

const TABS = [
  ['zubi', 'Zubi'],
  ['anamneza', 'Anamneza i napomene'],
  ['pregledi', 'Pregledi'],
  ['snimci', 'Snimci'],
  ['terapije', 'Terapije'],
  ['parodontologija', 'Parodontologija'],
  ['racuni', 'Računi'],
  ['podaci', 'Podaci'],
] as const;

/** Karton pacijenta. Isti ekran koriste vlasnik, doktor i pacijent, razlikuju se samo prava izmene. */
export function RecordView({ patientId, tab = 'zubi', basePath }: { patientId: string; tab?: string; basePath: string }) {
  const { state, user, findPatient, findUser } = useSession();
  const { open } = useDialogs();
  const { push } = useRouter();
  const patient = findPatient(patientId);

  if (!patient || !canViewRecord(user, patient)) {
    return <Panel><EmptyState icon={<LockOutlined />} title="Nemate pristup ovom kartonu" text="Doktor vidi samo kartone koji su mu dodeljeni. Dodelu menja vlasnik ordinacije." action={<Button component={Link} href="/">Nazad na početnu</Button>} /></Panel>;
  }
  const editable = canEditRecord(user, patient);
  const own = user.patientId === patient.id;
  const exams = state.exams.filter((e) => e.patientId === patientId);
  const active = exams.some((e) => e.status === 'inProgress');
  const therapies = exams.flatMap((e) => e.therapies.map((t) => ({ ...t, exam: e })));
  const billed = exams.filter((e) => examTotal(e) > 0);
  const debt = exams.reduce((s, e) => s + examDue(e), 0);

  return (
    <>
      <PageHeader
        title={
          <Stack direction="row" component="span" sx={{ gap: 1.5, alignItems: 'center' }}>
            <PersonAvatar person={patient} size={52} />
            <span>{own ? 'Moj karton' : fullName(patient)}</span>
          </Stack>
        }
        subtitle={
          <Stack direction="row" component="span" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <span>{own ? `${fullName(patient)}, ` : ''}{age(patient.birthDate)} god, {patient.phone}</span>
            {active && <Tag tone="info" label="Tretman u toku" component="span" />}
          </Stack>
        }
        actions={
          editable && (
            <>
              <Button startIcon={<EventAvailableOutlined />} variant="outlined" onClick={() => open({ type: 'appointment', patientId })}>Zakaži</Button>
              <Button startIcon={<Add />} variant="contained" onClick={() => open({ type: 'exam', patientId })}>Novi pregled</Button>
            </>
          )
        }
      />
      {/* Upozorenje ostaje vidljivo i dok se karton skroluje */}
      <Box sx={{ position: { md: 'sticky' }, top: 116, zIndex: 5, mb: 1.5 }}><MedicalAlert patient={patient} onEdit={editable && tab !== 'anamneza' ? () => push(`${basePath}/anamneza`) : undefined} /></Box>
      {editable && <ImportantNotes patient={patient} />}
      <Tabs value={TABS.some(([k]) => k === tab) ? tab : 'zubi'} onChange={(_, v) => push(`${basePath}/${v}`)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile={false} aria-label="Delovi kartona" sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        {TABS.map(([key, label]) => <Tab key={key} value={key} label={key === 'anamneza' && !editable ? 'Anamneza' : label} />)}
      </Tabs>

      {tab === 'zubi' && <TeethTab patient={patient} editable={editable} />}
      {tab === 'pregledi' && (
        <Stack sx={{ gap: 1.5, maxWidth: 900 }}>
          {exams.map((e, i) => <ExamCard key={e.id} exam={e} editable={editable} defaultOpen={i === 0} />)}
          {exams.length === 0 && <Panel><EmptyState icon={<EventAvailableOutlined />} title="Još nema pregleda" text="Prvi pregled će se pojaviti ovde." action={editable && <Button variant="contained" onClick={() => open({ type: 'exam', patientId })}>Unesi prvi pregled</Button>} /></Panel>}
        </Stack>
      )}
      {tab === 'anamneza' && <AnamnesisTab patient={patient} editable={editable} />}
      {tab === 'snimci' && <ImageGallery patientId={patientId} />}
      {tab === 'parodontologija' && <PerioTab patientId={patientId} editable={editable} />}
      {tab === 'terapije' && (
        <Panel sx={{ maxWidth: 900 }}>
          {therapies.length === 0 && <EmptyState icon={<MedicationOutlined />} title="Nema propisanih terapija" />}
          <Stack sx={{ gap: 2 }}>
            {therapies.map((t) => (
              <Stack key={t.id} direction="row" sx={{ gap: 2, justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="subtitle1">{t.medication}</Typography>
                  <Typography variant="body2">{t.dosage}, {frequencyLabel(t)}, {t.days} dana. {t.instructions}</Typography>
                  <Typography variant="caption" color="text.secondary">{doctorName(findUser(t.exam.doctorId))}, od {shortDate(t.exam.date)} do {shortDate(therapyEnd(t, t.exam.date))}</Typography>
                </Box>
                <Tag tone={isTherapyActive(t, t.exam.date) ? 'success' : 'default'} label={isTherapyActive(t, t.exam.date) ? 'Aktivna' : 'Završena'} />
              </Stack>
            ))}
          </Stack>
        </Panel>
      )}
      {tab === 'racuni' && (
        <Panel sx={{ maxWidth: 900 }} title={debt ? `Ostaje za plaćanje ${money(debt)}` : 'Sve je plaćeno'}>
          <Stack sx={{ gap: 0 }}>
            {billed.map((e) => {
              const status = PAYMENT_STATUS[paymentStatus(e)];
              return (
                <Stack key={e.id} direction="row" sx={{ gap: 1.5, py: 1.5, borderTop: 1, borderColor: 'divider', alignItems: 'center', flexWrap: 'wrap' }}>
                  <Box sx={{ flex: '1 1 180px' }}><Typography variant="subtitle1">{e.title}</Typography><Typography variant="body2" color="text.secondary">{shortDate(e.date)} Plaćeno {money(examPaid(e))}</Typography></Box>
                  <Tag tone={status.tone} label={status.label} />
                  <Typography sx={{ fontWeight: 700, minWidth: 110, textAlign: 'right' }}>{money(examTotal(e))}</Typography>
                  {editable && examDue(e) > 0 && <Button size="small" variant="outlined" onClick={() => open({ type: 'payment', examId: e.id })}>Uplata</Button>}
                </Stack>
              );
            })}
            {billed.length === 0 && <Typography color="text.secondary">Nema računa.</Typography>}
          </Stack>
        </Panel>
      )}
      {tab === 'podaci' && (
        <Panel title="Osnovni podaci" sx={{ maxWidth: 900 }} action={editable && <Button startIcon={<EditOutlined />} onClick={() => open({ type: 'patient', id: patientId })}>Izmeni</Button>}>
          <Box component="dl" sx={{ m: 0, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <Detail label="Ime i prezime">{fullName(patient)}</Detail>
            <Detail label="Datum rođenja">{longDate(patient.birthDate)} ({age(patient.birthDate)} god)</Detail>
            <Detail label="Adresa">{[patient.address, patient.city].filter(Boolean).join(', ')}</Detail>
            <Detail label="Telefon">{patient.phone}</Detail>
            <Detail label="Email">{patient.email}</Detail>
            <Detail label="JMBG">{patient.jmbg}</Detail>
            <Detail label="Kontakt za hitne slučajeve">{patient.emergencyContact.name && `${patient.emergencyContact.name}${patient.emergencyContact.relation ? ` (${patient.emergencyContact.relation})` : ''}, ${patient.emergencyContact.phone}`}</Detail>
            <Detail label="Dodeljeni doktori">{patient.doctorIds.map((id) => doctorName(findUser(id))).join(', ')}</Detail>
          </Box>
        </Panel>
      )}
    </>
  );
}
