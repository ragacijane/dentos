import { Box, ListItemButton, Stack, Typography } from '@mui/material';
import { WarningAmberRounded } from '@mui/icons-material';
import type { Appointment } from '@/types';
import { Tag } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { APPOINTMENT_STATUS, hasMedicalRisk } from '@/lib/dental';
import { addMinutes, friendlyDate, fullName, time } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export function AppointmentRow({ appointment: a, showDoctor, showDate }: { appointment: Appointment; showDoctor?: boolean; showDate?: boolean }) {
  const { findPatient, findUser, findService } = useSession();
  const { open } = useDialogs();
  const patient = findPatient(a.patientId);
  const doctor = findUser(a.doctorId);
  const status = APPOINTMENT_STATUS[a.status];
  return (
    <ListItemButton onClick={() => open({ type: 'appointment', id: a.id })} sx={{ gap: 2, borderRadius: 2, px: 1.5, py: 1.25, opacity: ['cancelled', 'noshow'].includes(a.status) ? 0.65 : 1 }}>
      <Box sx={{ width: 48, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
        <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }}>{time(a.start)}</Typography>
        <Typography variant="caption" color="text.secondary">{time(addMinutes(a.start, a.duration))}</Typography>
      </Box>
      <Box sx={{ width: 4, alignSelf: 'stretch', borderRadius: 2, bgcolor: doctor?.color ?? 'primary.main', flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" sx={{ gap: 0.75, alignItems: 'center' }}>
          <Typography sx={{ fontWeight: 700 }} noWrap>{fullName(patient)}</Typography>
          {patient && hasMedicalRisk(patient) && <WarningAmberRounded color="error" sx={{ fontSize: 18 }} titleAccess="Ima upozorenje u anamnezi" />}
        </Stack>
        <Typography variant="body2" color="text.secondary">{showDate && `${friendlyDate(a.start)}. `}{findService(a.serviceId)?.name}{showDoctor && `, ${doctorName(doctor)}`}</Typography>
      </Box>
      <Tag tone={status.tone} label={status.label} />
    </ListItemButton>
  );
}
