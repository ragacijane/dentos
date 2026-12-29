import { Box, Button, List, Paper, Stack, Typography } from '@mui/material';
import { Add, CoffeeOutlined, EventAvailableOutlined } from '@mui/icons-material';
import { AppointmentRow } from '@/components/appointments/AppointmentRow';
import { ExamInProgress } from '@/components/exam/ExamInProgress';
import { EmptyState, PageHeader, Panel } from '@/components/common/ui';
import { MedicalAlert } from '@/components/patient/MedicalAlert';
import { visibleAppointments } from '@/lib/access';
import { age, friendlyDate, fullName, plural, time, today } from '@/lib/format';
import { Link } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';
import { brand } from '@/theme';

export function DoctorDashboard() {
  const { state, user, actions, findPatient, findService } = useSession();
  const { open, toast } = useDialogs();
  const mine = visibleAppointments(state, user).sort((a, b) => a.start.localeCompare(b.start));
  const todays = mine.filter((a) => a.start.startsWith(today()) && !['requested', 'cancelled'].includes(a.status));
  const requests = mine.filter((a) => a.status === 'requested');
  const waiting = mine.filter((a) => a.start >= today() && ['confirmed', 'arrived'].includes(a.status));
  const next = waiting.find((a) => a.status === 'arrived') ?? waiting[0];
  const patient = next && findPatient(next.patientId);
  const inProgress = state.exams.filter((e) => e.doctorId === user.id && e.status === 'inProgress');

  return (
    <>
      <PageHeader title="Moj dan" subtitle={`${friendlyDate(today())}, ${plural(todays.length, ['termin', 'termina', 'termina'])}`} actions={<Button variant="contained" startIcon={<Add />} onClick={() => open({ type: 'appointment' })}>Novi termin</Button>} />
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.25fr) minmax(0, 1fr)' } }}>
        <Stack sx={{ gap: 2, minWidth: 0 }}>
          {next && patient && (
            <Paper elevation={0} sx={{ bgcolor: brand.deep, color: '#fff', borderRadius: 3, p: { xs: 2, md: 3 } }}>
              <Typography sx={{ color: '#B9D2D1' }}>{next.status === 'arrived' ? 'Čeka u ordinaciji' : 'Sledeći pacijent'}</Typography>
              <Typography variant="h4" component="h2" sx={{ mt: 0.5 }}>{fullName(patient)}</Typography>
              <Typography sx={{ mb: 2 }}>{friendlyDate(next.start)} u {time(next.start)}. {findService(next.serviceId)?.name}. {age(patient.birthDate)} god.</Typography>
              {next.note && <Typography sx={{ mb: 2, color: '#D5E5E4' }}>{next.note}</Typography>}
              <MedicalAlert patient={patient} />
              <Stack direction="row" sx={{ mt: 2, gap: 1, flexWrap: 'wrap' }}>
                {next.status === 'arrived' ? (
                  <Button size="large" variant="contained" sx={{ bgcolor: '#7FD9C8', color: brand.deep, '&:hover': { bgcolor: '#A5E6DA' } }} onClick={() => open({ type: 'exam', patientId: patient.id, appointmentId: next.id })}>Započni pregled</Button>
                ) : next.start.startsWith(today()) && (
                  <Button size="large" variant="contained" sx={{ bgcolor: '#7FD9C8', color: brand.deep, '&:hover': { bgcolor: '#A5E6DA' } }} onClick={() => { actions.saveAppointment({ ...next, status: 'arrived' }); toast('Pacijent je u čekaonici.'); }}>Pacijent je stigao</Button>
                )}
                <Button size="large" variant="outlined" color="inherit" component={Link} href={`/pacijenti/${patient.id}`}>Otvori karton</Button>
              </Stack>
            </Paper>
          )}
          <Panel title="Raspored za danas">
            {todays.length ? <List disablePadding sx={{ mx: -1.5 }}>{todays.map((a) => <AppointmentRow key={a.id} appointment={a} />)}</List> : <EmptyState icon={<CoffeeOutlined />} title="Danas nemate termina" />}
          </Panel>
        </Stack>
        <Stack sx={{ gap: 2, minWidth: 0 }}>
          <Panel title={`Zahtevi za termin (${requests.length})`}>
            {requests.length ? <List disablePadding sx={{ mx: -1.5 }}>{requests.map((a) => <AppointmentRow key={a.id} appointment={a} showDate />)}</List> : <EmptyState icon={<EventAvailableOutlined />} title="Nema novih zahteva" />}
          </Panel>
          <Panel title="Tretmani u toku">
            {inProgress.length ? inProgress.map((e) => <ExamInProgress key={e.id} exam={e} />) : <Typography color="text.secondary">Nema započetih tretmana.</Typography>}
          </Panel>
        </Stack>
      </Box>
    </>
  );
}
