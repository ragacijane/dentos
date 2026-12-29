import { useState } from 'react';
import { Box, Button, IconButton, List, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery, useTheme } from '@mui/material';
import { Add, ChevronLeft, ChevronRight, EventBusyOutlined } from '@mui/icons-material';
import { AppointmentRow } from '@/components/appointments/AppointmentRow';
import { ScheduleGrid } from '@/components/appointments/ScheduleGrid';
import type { ScheduleColumn } from '@/components/appointments/ScheduleGrid';
import { EmptyState, PageHeader, Panel } from '@/components/common/ui';
import { doctorName, visibleAppointments } from '@/lib/access';
import { addDays, DAYS, friendlyDate, parse, plural, shortDate, startOfWeek, today } from '@/lib/format';
import { hoursFor } from '@/lib/schedule';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export function AppointmentsView() {
  const phone = useMediaQuery(useTheme().breakpoints.down('md'));
  const { state, user, doctors } = useSession();
  const { open } = useDialogs();
  const isDoctor = user.role === 'doctor';
  const [date, setDate] = useState(today());
  const [mode, setMode] = useState<'day' | 'week'>('day');
  const [doctorId, setDoctorId] = useState(isDoctor ? user.id : 'all');
  const appointments = visibleAppointments(state, user);
  const requests = appointments.filter((a) => a.status === 'requested').sort((a, b) => a.start.localeCompare(b.start));
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date), i));
  const weekDoctor = doctorId === 'all' ? doctors[0]?.id : doctorId;
  const shown = doctors.filter((d) => doctorId === 'all' || d.id === doctorId);
  const dayItems = appointments.filter((a) => a.start.startsWith(date) && (doctorId === 'all' || a.doctorId === doctorId)).sort((a, b) => a.start.localeCompare(b.start));

  const columns: ScheduleColumn[] =
    mode === 'day'
      ? shown.map((d) => ({ key: d.id, title: doctorName(d), subtitle: d.chair, date, doctorId: d.id }))
      : week.map((d, i) => ({ key: d, title: DAYS[i], subtitle: `${parse(d).getDate()}. ${parse(d).getMonth() + 1}.`, date: d, doctorId: weekDoctor }));

  return (
    <>
      <PageHeader title="Termini" subtitle={mode === 'week' && !phone ? `${shortDate(week[0])} do ${shortDate(week[6])}` : friendlyDate(date)} actions={<Button variant="contained" startIcon={<Add />} onClick={() => open({ type: 'appointment', start: `${date}T09:00`, doctorId: doctorId === 'all' ? undefined : doctorId })}>Novi termin</Button>} />
      {requests.length > 0 && (
        <Panel title={`Čekaju potvrdu (${requests.length})`} sx={{ mb: 2 }}>
          <List disablePadding sx={{ mx: -1.5, display: 'grid', gridTemplateColumns: { lg: '1fr 1fr' } }}>{requests.map((a) => <AppointmentRow key={a.id} appointment={a} showDate showDoctor={!isDoctor} />)}</List>
        </Panel>
      )}
      <Stack direction="row" sx={{ gap: 1, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <IconButton aria-label="Prethodni" onClick={() => setDate(addDays(date, mode === 'week' && !phone ? -7 : -1))}><ChevronLeft /></IconButton>
        <Button variant="outlined" onClick={() => setDate(today())}>Danas</Button>
        <IconButton aria-label="Sledeći" onClick={() => setDate(addDays(date, mode === 'week' && !phone ? 7 : 1))}><ChevronRight /></IconButton>
        <TextField size="small" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} slotProps={{ htmlInput: { 'aria-label': 'Datum' } }} sx={{ width: 160 }} />
        <Box sx={{ flex: 1 }} />
        {!isDoctor && (
          <TextField select size="small" label="Doktor" value={mode === 'week' && !phone ? weekDoctor : doctorId} onChange={(e) => setDoctorId(e.target.value)} sx={{ width: { xs: '100%', sm: 220 } }}>
            {(mode === 'day' || phone) && <MenuItem value="all">Svi doktori</MenuItem>}
            {doctors.map((d) => <MenuItem key={d.id} value={d.id}>{doctorName(d)}</MenuItem>)}
          </TextField>
        )}
        {!phone && (
          <ToggleButtonGroup exclusive size="small" value={mode} onChange={(_, v) => v && setMode(v)} aria-label="Prikaz"><ToggleButton value="day" sx={{ px: 2 }}>Dan</ToggleButton><ToggleButton value="week" sx={{ px: 2 }}>Nedelja</ToggleButton></ToggleButtonGroup>
        )}
      </Stack>
      {phone && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.5, mb: 2 }}>
          {week.map((d, i) => (
            <Button key={d} onClick={() => setDate(d)} aria-pressed={d === date} variant={d === date ? 'contained' : 'text'} sx={{ minWidth: 0, height: 58, flexDirection: 'column', lineHeight: 1.3, color: d === date ? '#fff' : 'text.primary' }}>
              <Typography variant="caption">{DAYS[i].slice(0, 3)}</Typography>{parse(d).getDate()}
            </Button>
          ))}
        </Box>
      )}
      {phone ? (
        <Panel title={hoursFor(state.settings, date) ? plural(dayItems.length, ['termin', 'termina', 'termina']) : 'Ordinacija ne radi'}>
          {dayItems.length ? <List disablePadding sx={{ mx: -1.5 }}>{dayItems.map((a) => <AppointmentRow key={a.id} appointment={a} showDoctor={!isDoctor} />)}</List> : <EmptyState icon={<EventBusyOutlined />} title="Nema termina" />}
        </Panel>
      ) : (
        <Panel sx={{ p: { xs: 1, md: 1 } }}><ScheduleGrid columns={columns} appointments={appointments} /></Panel>
      )}
    </>
  );
}
