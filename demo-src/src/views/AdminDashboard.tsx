import { Box, Button, List, Paper, Stack, Typography } from '@mui/material';
import { Add, EventAvailableOutlined, EventBusyOutlined } from '@mui/icons-material';
import { AppointmentRow } from '@/components/appointments/AppointmentRow';
import { BarChart, BarList } from '@/components/charts/BarChart';
import { EmptyState, PageHeader, Panel } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { monthlyBilling, paymentsOn, totalDebt } from '@/lib/analytics';
import { friendlyDate, money, num, plural, today } from '@/lib/format';
import { Link } from '@/lib/router';
import { ACTIVE, occupancy } from '@/lib/schedule';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';
import { brand } from '@/theme';

export function AdminDashboard() {
  const { state, doctors } = useSession();
  const { open } = useDialogs();
  const date = today();
  const month = date.slice(0, 7);
  const todays = state.appointments.filter((a) => a.start.startsWith(date) && ACTIVE.includes(a.status) && a.status !== 'requested').sort((a, b) => a.start.localeCompare(b.start));
  const requests = state.appointments.filter((a) => a.status === 'requested').sort((a, b) => a.start.localeCompare(b.start));
  const monthExams = state.exams.filter((e) => e.date.startsWith(month));
  const figures = [
    { label: 'Naplaćeno danas', value: money(paymentsOn(state, date)), note: `${plural(todays.filter((a) => a.status === 'completed').length, ['završen termin', 'završena termina', 'završenih termina'])}` },
    { label: 'Naplaćeno ovog meseca', value: money(paymentsOn(state, month)), note: plural(monthExams.length, ['pregled', 'pregleda', 'pregleda']) },
    { label: 'Popunjenost stolica danas', value: `${Math.round(occupancy(state.appointments, state.settings, date) * 100)}%`, note: `${plural(todays.length, ['termin', 'termina', 'termina'])}, ${plural(state.settings.chairs, ['stolica', 'stolice', 'stolica'])}` },
    { label: 'Ukupna dugovanja', value: money(totalDebt(state)), note: 'svi nenaplaćeni pregledi' },
  ];

  return (
    <>
      <PageHeader title="Kontrolna tabla" subtitle={friendlyDate(date)} actions={<Button variant="contained" startIcon={<Add />} onClick={() => open({ type: 'appointment' })}>Novi termin</Button>} />
      <Paper elevation={0} sx={{ bgcolor: brand.deep, color: '#fff', borderRadius: 3, mb: 2, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, overflow: 'hidden' }}>
        {figures.map((f) => (
          <Box key={f.label} sx={{ p: { xs: 2, md: 3 }, boxShadow: `1px 1px 0 0 ${brand.deepSoft}` }}>
            <Typography variant="body2" sx={{ color: '#B9D2D1' }}>{f.label}</Typography>
            <Typography sx={{ fontSize: { xs: '1.25rem', sm: '1.75rem' }, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.3 }}>{f.value}</Typography>
            <Typography variant="caption" sx={{ color: '#B9D2D1' }}>{f.note}</Typography>
          </Box>
        ))}
      </Paper>
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.5fr) minmax(0, 1fr)' } }}>
        <Stack sx={{ gap: 2, minWidth: 0 }}>
          <Panel title="Prihod po mesecima" action={<Button component={Link} href="/finansije" size="small">Finansije</Button>}>
            <BarChart data={monthlyBilling(state)} series={['Naplaćeno', 'Dugovanje']} format={money} axis={(n) => `${num(n / 1000)}k`} />
          </Panel>
          <Panel title="Pregledi po doktoru, ovaj mesec">
            <BarList rows={doctors.map((d) => ({ label: doctorName(d), value: monthExams.filter((e) => e.doctorId === d.id).length, color: d.color }))} format={(n) => plural(n, ['pregled', 'pregleda', 'pregleda'])} />
          </Panel>
        </Stack>
        <Stack sx={{ gap: 2, minWidth: 0 }}>
          <Panel title={`Zahtevi za termin (${requests.length})`}>
            {requests.length ? <List disablePadding sx={{ mx: -1.5 }}>{requests.map((a) => <AppointmentRow key={a.id} appointment={a} showDate showDoctor />)}</List> : <EmptyState icon={<EventAvailableOutlined />} title="Svi zahtevi su rešeni" />}
          </Panel>
          <Panel title="Današnji raspored" action={<Button component={Link} href="/termini" size="small">Kalendar</Button>}>
            {todays.length ? <List disablePadding sx={{ mx: -1.5, maxHeight: 440, overflow: 'auto' }}>{todays.map((a) => <AppointmentRow key={a.id} appointment={a} showDoctor />)}</List> : <EmptyState icon={<EventBusyOutlined />} title="Danas nema termina" />}
          </Panel>
        </Stack>
      </Box>
    </>
  );
}
