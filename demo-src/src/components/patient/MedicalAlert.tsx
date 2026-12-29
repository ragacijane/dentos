import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { CheckCircleOutlined, StickyNote2Outlined, WarningAmberRounded } from '@mui/icons-material';
import type { PatientRecord } from '@/types';
import { hasMedicalRisk } from '@/lib/dental';

/** Trajni baner na vrhu kartona: alergije, bolesti i terapija koje utiču na zahvat. */
export function MedicalAlert({ patient, onEdit }: { patient: PatientRecord; onEdit?: () => void }) {
  if (!hasMedicalRisk(patient)) {
    return (
      <Paper variant="outlined" sx={{ px: 2, py: 1.25, borderRadius: 2.5, display: 'flex', gap: 1.25, alignItems: 'center' }}>
        <CheckCircleOutlined color="success" />
        <Typography variant="body2">Nema evidentiranih alergija ni hroničnih bolesti.</Typography>
        {onEdit && <Button size="small" onClick={onEdit} sx={{ ml: 'auto', flexShrink: 0 }}>Upiši</Button>}
      </Paper>
    );
  }
  const groups = [
    { label: 'Alergije', items: patient.allergies },
    { label: 'Bolesti', items: patient.conditions },
    { label: 'Terapija', items: patient.medications },
  ].filter((g) => g.items.length);
  return (
    <Paper role="alert" elevation={0} sx={{ px: 2, py: 1.5, borderRadius: 2.5, bgcolor: '#A8202C', color: '#fff', display: 'flex', gap: 1.5 }}>
      <WarningAmberRounded sx={{ mt: 0.25 }} />
      <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 4, rowGap: 1 }}>
        {groups.map((g) => (
          <Box key={g.label}>
            <Typography variant="caption" sx={{ color: '#FFD9DC' }}>{g.label}</Typography>
            <Typography sx={{ fontWeight: 700, lineHeight: 1.35 }}>{g.items.join(', ')}</Typography>
          </Box>
        ))}
      </Stack>
      {onEdit && <Button size="small" color="inherit" onClick={onEdit} sx={{ ml: 'auto', flexShrink: 0, alignSelf: 'center' }}>Izmeni</Button>}
    </Paper>
  );
}

/** Napomene označene kao važne. Prikazuje se samo osoblju. */
export function ImportantNotes({ patient }: { patient: PatientRecord }) {
  const notes = (patient.notes ?? []).filter((n) => n.important);
  if (!notes.length) return null;
  return (
    <Paper elevation={0} sx={{ px: 2, py: 1.25, mb: 1.5, borderRadius: 2.5, bgcolor: '#FCEBD5', color: '#6E3700', display: 'flex', gap: 1.5 }}>
      <StickyNote2Outlined />
      <Box sx={{ minWidth: 0 }}>{notes.map((n) => <Typography key={n.id} sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{n.text}</Typography>)}</Box>
    </Paper>
  );
}
