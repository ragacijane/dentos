import { createPortal } from 'react-dom';
import { Box, Button, Stack, Typography } from '@mui/material';
import { PrintOutlined } from '@mui/icons-material';
import type { Examination } from '@/types';
import { ResponsiveDialog } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { examPaid, examTotal, frequencyLabel, surfaceName, TOOTH_STATUS } from '@/lib/dental';
import { fullName, longDate, money, shortDate } from '@/lib/format';
import { useSession } from '@/store/DemoStore';

/** Izveštaj sa receptom. Pregledač ga štampa ili čuva kao PDF. */
export function ReportDialog({ examId, onClose }: { examId: string; onClose: () => void }) {
  const { state } = useSession();
  const exam = state.exams.find((e) => e.id === examId)!;
  return (
    <ResponsiveDialog title="Izveštaj i recept" maxWidth="md" onClose={onClose} actions={<><Typography variant="caption" color="text.secondary" sx={{ mr: 'auto' }}>U prozoru za štampu izaberite „Sačuvaj kao PDF“.</Typography><Button variant="contained" startIcon={<PrintOutlined />} onClick={() => window.print()}>PDF ili štampa</Button></>}>
      <Report exam={exam} />
      {createPortal(<div className="print-only"><Report exam={exam} /></div>, document.body)}
    </ResponsiveDialog>
  );
}

function Report({ exam }: { exam: Examination }) {
  const { state, findPatient, findUser } = useSession();
  const patient = findPatient(exam.patientId)!;
  const doctor = findUser(exam.doctorId);
  const { settings } = state;
  const row = (label: string, value: string) => value && <Typography sx={{ mb: 1 }}><b>{label}:</b> {value}</Typography>;
  return (
    <Box sx={{ color: '#10272C', bgcolor: '#fff' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2, pb: 2, borderBottom: '2px solid #0A7568', flexWrap: 'wrap' }}>
        <Box><Typography variant="h5">{settings.name}</Typography><Typography variant="body2">{settings.address}<br />{settings.phone}, {settings.email}</Typography></Box>
        <Box sx={{ textAlign: { sm: 'right' } }}><Typography variant="subtitle1">Izveštaj lekara stomatologa</Typography><Typography variant="body2">{longDate(exam.date)}</Typography></Box>
      </Stack>
      <Box sx={{ py: 2 }}>
        <Typography variant="h6">{fullName(patient)}</Typography>
        <Typography variant="body2">Rođen/a {shortDate(patient.birthDate)} {patient.address}, {patient.city}</Typography>
        {patient.allergies.length > 0 && <Typography variant="body2" sx={{ fontWeight: 700, color: 'error.main' }}>Alergije: {patient.allergies.join(', ')}</Typography>}
      </Box>
      {row('Zahvat', exam.title)}
      {row('Dijagnoza', exam.diagnosis)}
      {row('Zubi', exam.teeth.map((w) => `${w.tooth} (${[TOOTH_STATUS[w.status].label.toLowerCase(), ...w.surfaces.map((s) => surfaceName(s, w.tooth))].join(', ')})`).join('; '))}
      {row('Opis rada', exam.description)}
      {row('Materijali', exam.materials.join(', '))}
      {row('Plan', exam.plan)}
      {exam.therapies.length > 0 && (
        <Box sx={{ my: 2, p: 2, border: '1px solid #9DB0B2', borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>Rp.</Typography>
          {exam.therapies.map((t) => <Typography key={t.id} sx={{ mb: 1 }}><b>{t.medication}</b><br />{t.dosage}, {frequencyLabel(t)}, {t.days} dana. {t.instructions}</Typography>)}
        </Box>
      )}
      {row('Preporuke', exam.advice)}
      {row('Obračun', `${money(examTotal(exam))}, plaćeno ${money(examPaid(exam))}`)}
      <Box sx={{ mt: 5, ml: 'auto', width: 240, borderTop: '1px solid #10272C', pt: 0.5, textAlign: 'center' }}>
        <Typography variant="body2">{doctorName(doctor)}{doctor?.license && <><br />Licenca {doctor.license}</>}</Typography>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>Primer iz demo aplikacije, nije važeći medicinski dokument.</Typography>
    </Box>
  );
}
