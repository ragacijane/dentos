import { Box, ButtonBase, Typography } from '@mui/material';
import type { Appointment } from '@/types';
import { APPOINTMENT_STATUS } from '@/lib/dental';
import { fromMinutes, fullName, now, time, toMinutes } from '@/lib/format';
import { hoursFor } from '@/lib/schedule';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export interface ScheduleColumn {
  key: string;
  title: string;
  subtitle?: string;
  date: string;
  doctorId: string;
}
const HOUR = 76;

/** Kalendar po satima. Kolone su doktori (dan) ili dani (nedelja). */
export function ScheduleGrid({ columns, appointments }: { columns: ScheduleColumn[]; appointments: Appointment[] }) {
  const { state, findPatient, findService, findUser } = useSession();
  const { open } = useDialogs();
  const working = state.settings.hours.filter((h) => h.open);
  const from = Math.floor(Math.min(...working.map((h) => toMinutes(h.from)), 540) / 60);
  const to = Math.ceil(Math.max(...working.map((h) => toMinutes(h.to)), 1020) / 60);
  const hours = Array.from({ length: to - from }, (_, i) => from + i);
  const top = (minutes: number) => ((minutes - from * 60) / 60) * HOUR;

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: `52px repeat(${columns.length}, minmax(130px, 1fr))`, minWidth: 52 + columns.length * 130 }}>
        <Box />
        {columns.map((c) => (
          <Box key={c.key} sx={{ p: 1, borderLeft: 1, borderColor: 'divider', textAlign: 'center' }}>
            <Typography variant="subtitle2" color={c.date === now().slice(0, 10) ? 'primary' : 'inherit'}>{c.title}</Typography>
            <Typography variant="caption" color="text.secondary">{c.subtitle}</Typography>
          </Box>
        ))}
        <Box sx={{ position: 'relative', height: hours.length * HOUR }}>
          {hours.map((h) => <Typography key={h} variant="caption" color="text.secondary" sx={{ position: 'absolute', top: top(h * 60) + 2, right: 8 }}>{fromMinutes(h * 60)}</Typography>)}
        </Box>
        {columns.map((c) => {
          const hoursOpen = hoursFor(state.settings, c.date);
          const items = appointments.filter((a) => a.doctorId === c.doctorId && a.start.startsWith(c.date) && !['cancelled', 'noshow'].includes(a.status));
          return (
            <Box key={c.key} sx={{ position: 'relative', height: hours.length * HOUR, borderLeft: 1, borderColor: 'divider' }}>
              {hours.flatMap((h) => [h * 60, h * 60 + 30]).map((m) => {
                const enabled = !!hoursOpen && m >= toMinutes(hoursOpen.from) && m < toMinutes(hoursOpen.to);
                return <ButtonBase key={m} disabled={!enabled} aria-label={`Zakaži ${c.title} u ${fromMinutes(m)}`} onClick={() => open({ type: 'appointment', doctorId: c.doctorId, start: `${c.date}T${fromMinutes(m)}` })} sx={{ position: 'absolute', insetInline: 0, top: top(m), height: HOUR / 2, borderTop: m % 60 ? 0 : 1, borderColor: 'divider', bgcolor: enabled ? 'transparent' : 'background.default', '&:hover': { bgcolor: '#DDF1EC' }, '&.Mui-focusVisible': { boxShadow: 'inset 0 0 0 2px #0A7568' } }} />;
              })}
              {items.map((a) => {
                const color = findUser(a.doctorId)?.color ?? '#0A7568';
                const requested = a.status === 'requested';
                const name = fullName(findPatient(a.patientId));
                return (
                  <ButtonBase key={a.id} onClick={() => open({ type: 'appointment', id: a.id })} aria-label={`${time(a.start)} ${name}, ${APPOINTMENT_STATUS[a.status].label}`} sx={{ position: 'absolute', left: 3, right: 3, top: top(toMinutes(time(a.start))) + 1, height: (a.duration / 60) * HOUR - 3, borderRadius: 1.5, px: 1, py: 0.5, display: 'block', textAlign: 'left', overflow: 'hidden', bgcolor: requested ? '#fff' : a.status === 'completed' ? '#E8EEEE' : color, color: requested || a.status === 'completed' ? 'text.primary' : '#fff', border: requested ? `2px dashed ${color}` : 0, '&:hover': { filter: 'brightness(.94)' }, '&.Mui-focusVisible': { outline: '3px solid #0C2F35' } }}>
                    <Typography variant="caption" component="div" noWrap sx={{ fontWeight: 700, lineHeight: 1.25 }}>{time(a.start)} {name}</Typography>
                    <Typography variant="caption" component="div" noWrap sx={{ lineHeight: 1.25 }}>{requested || a.status === 'arrived' ? `${APPOINTMENT_STATUS[a.status].label}: ` : ''}{findService(a.serviceId)?.name}</Typography>
                  </ButtonBase>
                );
              })}
              {now().startsWith(c.date) && toMinutes(time(now())) >= from * 60 && toMinutes(time(now())) <= to * 60 && <Box aria-hidden sx={{ position: 'absolute', insetInline: 0, top: top(toMinutes(time(now()))), height: 2, bgcolor: 'error.main', pointerEvents: 'none' }} />}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
