import { useState } from 'react';
import { Box, Button, ButtonBase, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { ResponsiveDialog } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { addDays, DAYS_SHORT, friendlyDate, parse, today, uid, weekday } from '@/lib/format';
import { freeSlots, hoursFor } from '@/lib/schedule';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

/** Pacijent bira uslugu, doktora i slobodno vreme, pa šalje zahtev koji ordinacija potvrđuje. */
export function BookingDialog({ rescheduleId, onClose }: { rescheduleId?: string; onClose: () => void }) {
  const { state, user, doctors, actions, findPatient, findService } = useSession();
  const { toast } = useDialogs();
  const existing = state.appointments.find((a) => a.id === rescheduleId);
  const others = state.appointments.filter((a) => a.id !== rescheduleId);
  const services = state.services.filter((s) => s.active && ['Dijagnostika', 'Preventiva', 'Konzervativa', 'Estetika'].includes(s.category) || s.id === existing?.serviceId);
  const [serviceId, setServiceId] = useState(existing?.serviceId ?? services[0].id);
  const own = findPatient(user.patientId)?.doctorIds.find((d) => doctors.some((x) => x.id === d));
  const [doctorId, setDoctorId] = useState(existing?.doctorId ?? own ?? doctors[0]?.id ?? '');
  const duration = findService(serviceId)!.duration;
  const slotsFor = (date: string, doctor = doctorId, length = duration) => freeSlots(others, state.settings, { date, doctorId: doctor, patientId: user.patientId, duration: length });
  const days = Array.from({ length: 21 }, (_, i) => addDays(today(), i)).filter((d) => hoursFor(state.settings, d));
  const [day, setDay] = useState(() => days.find((d) => slotsFor(d).length) ?? days[0]);
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState(existing?.note ?? '');
  const slots = slotsFor(day);

  const submit = () => {
    if (existing) actions.saveAppointment({ ...existing, status: 'cancelled' });
    actions.saveAppointment({ id: uid('a'), patientId: user.patientId, doctorId, start: `${day}T${slot}`, duration, serviceId, status: 'requested', note });
    toast('Zahtev je poslat. Javićemo vam čim ordinacija potvrdi termin.');
    onClose();
  };
  const cell = (active: boolean) => ({ borderRadius: 2, border: 1, borderColor: active ? 'primary.main' : 'divider', bgcolor: active ? 'primary.main' : 'background.paper', color: active ? '#fff' : 'text.primary', fontWeight: 700, fontSize: 15, '&.Mui-focusVisible': { outline: '2px solid #0C2F35' } });

  return (
    <ResponsiveDialog title={existing ? 'Promena termina' : 'Zakažite termin'} onClose={onClose} actions={<><Typography variant="body2" sx={{ mr: 'auto' }}>{slot && `${friendlyDate(day)} u ${slot}`}</Typography><Button variant="contained" size="large" disabled={!slot || !slots.includes(slot)} onClick={submit}>Pošalji zahtev</Button></>}>
      <Stack sx={{ gap: 2.5 }}>
        <TextField select label="Usluga" value={serviceId} onChange={(e) => { setServiceId(e.target.value); setSlot(''); }}>{services.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}</TextField>
        <TextField select label="Doktor" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setSlot(''); }}>{doctors.map((d) => <MenuItem key={d.id} value={d.id}>{doctorName(d)}, {d.specialty}</MenuItem>)}</TextField>
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Dan</Typography>
          <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1, mx: -0.5, px: 0.5, pt: 0.5 }}>
            {days.map((d) => (
              <ButtonBase key={d} aria-pressed={d === day} aria-label={friendlyDate(d)} disabled={!slotsFor(d).length} onClick={() => { setDay(d); setSlot(''); }} sx={{ ...cell(d === day), flex: 'none', width: 60, height: 64, flexDirection: 'column', '&.Mui-disabled': { opacity: 0.4 } }}>
                <Typography variant="caption" sx={{ color: 'inherit' }}>{DAYS_SHORT[weekday(d)]}</Typography>
                {parse(d).getDate()}. {parse(d).getMonth() + 1}.
              </ButtonBase>
            ))}
          </Box>
        </Box>
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Slobodna vremena, {friendlyDate(day).toLowerCase()}</Typography>
          {slots.length === 0 && <Typography color="text.secondary">Nema slobodnih termina, izaberite drugi dan.</Typography>}
          <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))' }}>
            {slots.map((s) => <ButtonBase key={s} aria-pressed={s === slot} onClick={() => setSlot(s)} sx={{ ...cell(s === slot), height: 46 }}>{s}</ButtonBase>)}
          </Box>
        </Box>
        <TextField label="Napomena za ordinaciju (opciono)" multiline minRows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Stack>
    </ResponsiveDialog>
  );
}
