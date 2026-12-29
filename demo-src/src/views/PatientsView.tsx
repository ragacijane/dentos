import { useState } from 'react';
import { Box, Button, Chip, InputAdornment, List, ListItemButton, ListItemText, Stack, Table, TableBody, TableCell, TableHead, TablePagination, TableRow, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import { PersonAddAlt, PersonSearchOutlined, Search, WarningAmberRounded } from '@mui/icons-material';
import { EmptyState, PageHeader, Panel, PersonAvatar } from '@/components/common/ui';
import { visiblePatients } from '@/lib/access';
import { examDue, hasMedicalRisk } from '@/lib/dental';
import { age, friendlyDate, fullName, money, normalize, now, plural, shortDate } from '@/lib/format';
import { useRouter } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

type Filter = 'all' | 'risk' | 'debt' | 'active';
const FILTERS: [Filter, string][] = [['all', 'Svi'], ['active', 'Tretman u toku'], ['risk', 'Medicinsko upozorenje'], ['debt', 'Dugovanje']];
const PAGE = 12;

export function PatientsView() {
  const phone = useMediaQuery(useTheme().breakpoints.down('md'));
  const { state, user } = useSession();
  const { open } = useDialogs();
  const { push } = useRouter();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(0);

  const rows = visiblePatients(state, user)
    .map((p) => {
      const exams = state.exams.filter((e) => e.patientId === p.id);
      return {
        patient: p, last: exams[0]?.date, debt: exams.reduce((s, e) => s + examDue(e), 0), active: exams.some((e) => e.status === 'inProgress'),
        next: state.appointments.filter((a) => a.patientId === p.id && a.start > now() && a.status === 'confirmed').sort((a, b) => a.start.localeCompare(b.start))[0]?.start,
      };
    })
    .filter((r) => normalize(`${fullName(r.patient)} ${r.patient.phone}`).includes(normalize(query)))
    .filter((r) => filter === 'all' || (filter === 'risk' && hasMedicalRisk(r.patient)) || (filter === 'debt' && r.debt > 0) || (filter === 'active' && r.active))
    .sort((a, b) => a.patient.lastName.localeCompare(b.patient.lastName, 'sr-Latn') || a.patient.firstName.localeCompare(b.patient.firstName, 'sr-Latn'));
  const visible = rows.slice(page * PAGE, page * PAGE + PAGE);
  const risk = <WarningAmberRounded color="error" sx={{ fontSize: 18 }} titleAccess="Ima upozorenje u anamnezi" />;

  return (
    <>
      <PageHeader title="Pacijenti" subtitle={user.role === 'doctor' ? `${plural(rows.length, ['karton', 'kartona', 'kartona'])} dodeljeno vama` : plural(rows.length, ['karton', 'kartona', 'kartona'])} actions={<Button variant="contained" startIcon={<PersonAddAlt />} onClick={() => open({ type: 'patient' })}>Novi pacijent</Button>} />
      <Panel>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ gap: 1.5, mb: 2, alignItems: { md: 'center' } }}>
          <TextField size="small" placeholder="Ime, prezime ili telefon" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} slotProps={{ htmlInput: { 'aria-label': 'Filtriraj pacijente' }, input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> } }} sx={{ minWidth: { md: 300 } }} />
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>{FILTERS.map(([key, label]) => <Chip key={key} label={label} onClick={() => { setFilter(key); setPage(0); }} color={filter === key ? 'primary' : 'default'} sx={{ height: 36 }} />)}</Stack>
        </Stack>
        {rows.length === 0 && <EmptyState icon={<PersonSearchOutlined />} title="Nema pacijenata za ovaj izbor" text="Promenite pretragu ili filter." />}
        {rows.length > 0 && phone && (
          <List disablePadding sx={{ mx: -1 }}>
            {visible.map(({ patient: p, last, debt }) => (
              <ListItemButton key={p.id} onClick={() => push(`/pacijenti/${p.id}`)} sx={{ px: 1, gap: 1.5, borderRadius: 2 }}>
                <PersonAvatar person={p} />
                <ListItemText primary={<Stack direction="row" sx={{ gap: 0.75, alignItems: 'center' }}>{fullName(p)}{hasMedicalRisk(p) && risk}</Stack>} secondary={`${age(p.birthDate)} god${last ? `, poseta ${shortDate(last)}` : ''}`} slotProps={{ primary: { component: 'div', sx: { fontWeight: 700 } } }} />
                {debt > 0 && <Typography variant="body2" color="error" sx={{ fontWeight: 700 }}>{money(debt)}</Typography>}
              </ListItemButton>
            ))}
          </List>
        )}
        {rows.length > 0 && !phone && (
          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead><TableRow><TableCell>Pacijent</TableCell><TableCell>Telefon</TableCell><TableCell>Poslednja poseta</TableCell><TableCell>Naredni termin</TableCell><TableCell align="right">Dug</TableCell></TableRow></TableHead>
              <TableBody>
                {visible.map(({ patient: p, last, next, debt }) => (
                  <TableRow key={p.id} hover onClick={() => push(`/pacijenti/${p.id}`)} sx={{ cursor: 'pointer' }}>
                    <TableCell>
                      <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
                        <PersonAvatar person={p} size={36} />
                        <Box><Stack direction="row" sx={{ gap: 0.75, alignItems: 'center' }}><Box component="a" href={`#/pacijenti/${p.id}`} sx={{ fontWeight: 700, color: 'inherit', textDecoration: 'none' }}>{fullName(p)}</Box>{hasMedicalRisk(p) && risk}</Stack><Typography variant="caption" color="text.secondary">{age(p.birthDate)} god, {p.city}</Typography></Box>
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{p.phone}</TableCell>
                    <TableCell>{last ? shortDate(last) : 'Nema poseta'}</TableCell>
                    <TableCell>{next ? friendlyDate(next) : ''}</TableCell>
                    <TableCell align="right" sx={{ color: debt ? 'error.main' : 'text.secondary', fontWeight: debt ? 700 : 400, whiteSpace: 'nowrap' }}>{debt ? money(debt) : 'Nema'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
        {rows.length > PAGE && <TablePagination component="div" count={rows.length} page={page} rowsPerPage={PAGE} rowsPerPageOptions={[PAGE]} onPageChange={(_, p) => setPage(p)} labelDisplayedRows={({ from, to, count }) => `${from} do ${to} od ${count}`} getItemAriaLabel={(type) => (type === 'next' ? 'Sledeća strana' : 'Prethodna strana')} />}
      </Panel>
    </>
  );
}
