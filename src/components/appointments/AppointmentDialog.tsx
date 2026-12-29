import { useState } from 'react';
import { Alert, Autocomplete, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import type { Appointment, AppointmentStatus } from '@/types';
import { TimeSelect } from '@/components/common/TimeSelect';
import { ResponsiveDialog, Tag } from '@/components/common/ui';
import { MedicalAlert } from '@/components/patient/MedicalAlert';
import { canEditRecord, doctorName, visiblePatients } from '@/lib/access';
import { APPOINTMENT_STATUS } from '@/lib/dental';
import { fromMinutes, fullName, time, today, uid } from '@/lib/format';
import { useRouter } from '@/lib/router';
import { findConflict, fitsHours, freeSlots } from '@/lib/schedule';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

interface Props {
  id?: string;
  patientId?: string;
  doctorId?: string;
  start?: string;
  onClose: () => void;
}
/** Zakazivanje, izmena i vođenje termina kroz statuse. */
export function AppointmentDialog({ id, patientId, doctorId, start, onClose }: Props) {
  const { state, user, doctors, actions, findPatient } = useSession();
  const { open, toast } = useDialogs();
  const { push } = useRouter();
  const services = state.services.filter((s) => s.active);
  const [form, setForm] = useState<Appointment>(
    () =>
      state.appointments.find((a) => a.id === id) ?? {
        id: uid('a'), patientId: patientId ?? '', doctorId: doctorId ?? (user.role === 'doctor' ? user.id : doctors[0]?.id ?? ''),
        start: start ?? `${today()}T09:00`, duration: services[0].duration, serviceId: services[0].id, status: 'confirmed', note: '',
      },
  );
  const set = (change: Partial<Appointment>) => setForm({ ...form, ...change });
  const patient = findPatient(form.patientId);
  const conflict = form.patientId ? findConflict(state.appointments, form) : undefined;
  const outside = !fitsHours(state.settings, form.start, form.duration);
  const isOpen = ['requested', 'confirmed', 'arrived'].includes(form.status);
  const slots = freeSlots(state.appointments.filter((a) => a.id !== form.id), state.settings, { date: form.start.slice(0, 10), doctorId: form.doctorId, patientId: form.patientId, duration: form.duration });

  const save = (status: AppointmentStatus, message: string) => {
    actions.saveAppointment({ ...form, status });
    toast(message);
    onClose();
  };
  const startExam = () => open({ type: 'exam', patientId: form.patientId, appointmentId: form.id });
  const invalid = !form.patientId || !!conflict || outside;

  return (
    <ResponsiveDialog
      title={id ? 'Termin' : 'Novi termin'}
      onClose={onClose}
      actions={
        !id ? (
          <><Button onClick={onClose}>Odustani</Button><Button variant="contained" disabled={invalid} onClick={() => save('confirmed', 'Termin je zakazan.')}>Zakaži</Button></>
        ) : isOpen ? (
          <>
            <Button color="error" onClick={() => save('cancelled', 'Termin je otkazan.')} sx={{ mr: 'auto' }}>Otkaži termin</Button>
            {form.status === 'confirmed' && form.start.slice(0, 10) <= today() && <Button onClick={() => save('noshow', 'Zabeleženo je da pacijent nije došao.')}>Nije došao</Button>}
            {form.status !== 'requested' && <Button disabled={invalid} onClick={() => save(form.status, 'Izmene termina su sačuvane.')}>Sačuvaj</Button>}
            {form.status === 'requested' && <Button variant="contained" disabled={invalid} onClick={() => save('confirmed', 'Termin je potvrđen, pacijent je obavešten.')}>Potvrdi termin</Button>}
            {form.status === 'confirmed' && <Button variant={form.start.startsWith(today()) ? 'contained' : 'outlined'} onClick={() => save('arrived', 'Pacijent je u čekaonici.')}>Pacijent je stigao</Button>}
            {form.status === 'arrived' && <Button variant="contained" onClick={startExam}>Započni pregled</Button>}
          </>
        ) : undefined
      }
    >
      <Stack sx={{ gap: 2 }}>
        {id ? (
          <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="h6">{fullName(patient)}</Typography>
            <Tag tone={APPOINTMENT_STATUS[form.status].tone} label={APPOINTMENT_STATUS[form.status].label} />
            {patient && canEditRecord(user, patient) && <Button size="small" onClick={() => { onClose(); push(`/pacijenti/${patient.id}`); }}>Otvori karton</Button>}
          </Stack>
        ) : (
          <Autocomplete options={visiblePatients(state, user)} value={patient ?? null} getOptionLabel={fullName} getOptionKey={(p) => p.id} onChange={(_, p) => set({ patientId: p?.id ?? '' })} noOptionsText="Nema takvog pacijenta" renderInput={(params) => <TextField {...params} label="Pacijent" required />} />
        )}
        {patient && <MedicalAlert patient={patient} />}
        <Box component="fieldset" disabled={!isOpen} sx={{ border: 0, p: 0, m: 0, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextField select label="Usluga" value={form.serviceId} disabled={!isOpen} onChange={(e) => set({ serviceId: e.target.value, duration: services.find((s) => s.id === e.target.value)!.duration })}>
            {state.services.filter((s) => s.active || s.id === form.serviceId).map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
          </TextField>
          <TextField select label="Doktor" value={form.doctorId} disabled={user.role === 'doctor' || !isOpen} onChange={(e) => set({ doctorId: e.target.value })}>
            {state.users.filter((u) => u.role === 'doctor' && (u.active || u.id === form.doctorId)).map((d) => <MenuItem key={d.id} value={d.id}>{doctorName(d)}</MenuItem>)}
          </TextField>
          <TextField label="Datum" type="date" value={form.start.slice(0, 10)} disabled={!isOpen} onChange={(e) => e.target.value && set({ start: `${e.target.value}T${time(form.start)}` })} slotProps={{ inputLabel: { shrink: true } }} />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TimeSelect label="Vreme" step={15} value={time(form.start)} disabled={!isOpen} onChange={(t) => set({ start: `${form.start.slice(0, 10)}T${t}` })} />
            <TextField select label="Trajanje" value={form.duration} disabled={!isOpen} onChange={(e) => set({ duration: Number(e.target.value) })}>{[...new Set([15, 30, 45, 60, 90, 120, form.duration])].sort((a, b) => a - b).map((m) => <MenuItem key={m} value={m}>{fromMinutes(m)} h</MenuItem>)}</TextField>
          </Box>
          <TextField label="Napomena" multiline minRows={2} value={form.note} disabled={!isOpen} onChange={(e) => set({ note: e.target.value })} sx={{ gridColumn: '1 / -1' }} />
        </Box>
        {isOpen && conflict && <Alert severity="error">Termin se preklapa: {fullName(findPatient(conflict.patientId))} u {time(conflict.start)}.</Alert>}
        {isOpen && outside && <Alert severity="warning">Izabrano vreme je van radnog vremena ordinacije.</Alert>}
        {isOpen && (conflict || outside) && slots.length > 0 && <Typography variant="body2">Slobodno tog dana: {slots.slice(0, 8).join(', ')}</Typography>}
      </Stack>
    </ResponsiveDialog>
  );
}
