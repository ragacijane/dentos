import { ListItemButton, ListItemText } from '@mui/material';
import type { Examination } from '@/types';
import { fullName } from '@/lib/format';
import { Link } from '@/lib/router';
import { useSession } from '@/store/DemoStore';

export function ExamInProgress({ exam }: { exam: Examination }) {
  const { findPatient } = useSession();
  return (
    <ListItemButton component={Link} href={`/pacijenti/${exam.patientId}`} sx={{ mx: -1.5, px: 1.5, borderRadius: 2 }}>
      <ListItemText primary={`${fullName(findPatient(exam.patientId))}, ${exam.title.toLowerCase()}`} secondary={exam.plan} slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
    </ListItemButton>
  );
}
