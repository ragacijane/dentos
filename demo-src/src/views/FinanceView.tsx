import { useState } from 'react';
import { Box, Button, Chip, MenuItem, Stack, TablePagination, TextField, Typography } from '@mui/material';
import { FileDownloadOutlined, ReceiptLongOutlined } from '@mui/icons-material';
import type { PaymentStatus } from '@/types';
import { BarList } from '@/components/charts/BarChart';
import { EmptyState, PageHeader, Panel, Tag } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { examDue, examPaid, examTotal, PAYMENT_STATUS, paymentStatus } from '@/lib/dental';
import { downloadCsv } from '@/lib/files';
import { addDays, fullName, money, shortDate, today } from '@/lib/format';
import { Link } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

const PERIODS = [[30, 'Poslednjih 30 dana'], [90, 'Poslednjih 90 dana'], [185, 'Poslednjih 6 meseci']] as const;
const PAGE = 10;

export function FinanceView() {
  const { state, findPatient, findUser } = useSession();
  const { open } = useDialogs();
  const [period, setPeriod] = useState<number>(30);
  const [status, setStatus] = useState<PaymentStatus | 'all'>('all');
  const [page, setPage] = useState(0);
  const inPeriod = state.exams.filter((e) => e.date.slice(0, 10) >= addDays(today(), -period) && examTotal(e) > 0);
  const rows = inPeriod.filter((e) => status === 'all' || paymentStatus(e) === status);
  const total = inPeriod.reduce((s, e) => s + examTotal(e), 0);
  const due = inPeriod.reduce((s, e) => s + examDue(e), 0);
  const group = (entries: [string, number][]) => {
    const sums = new Map<string, number>();
    entries.forEach(([k, v]) => sums.set(k, (sums.get(k) ?? 0) + v));
    return [...sums].sort((a, b) => b[1] - a[1]);
  };
  const byService = group(inPeriod.flatMap((e) => e.items.filter((i) => i.price > 0).map((i): [string, number] => [i.name, i.price * i.qty * (1 - e.discount / 100)])));
  const byDoctor = group(inPeriod.map((e): [string, number] => [e.doctorId, examTotal(e)]));

  const exportCsv = () =>
    downloadCsv(`dentos-racuni-${today()}.csv`, [
      ['Datum', 'Pacijent', 'Doktor', 'Zahvat', 'Ukupno', 'Plaćeno', 'Dug', 'Status'],
      ...rows.map((e) => [shortDate(e.date), fullName(findPatient(e.patientId)), doctorName(findUser(e.doctorId)), e.title, examTotal(e), examPaid(e), examDue(e), PAYMENT_STATUS[paymentStatus(e)].label]),
    ]);

  return (
    <>
      <PageHeader
        title="Finansije"
        subtitle={`Fakturisano ${money(total)}, naplaćeno ${money(total - due)}, dug ${money(due)}`}
        actions={
          <>
            <TextField select size="small" value={period} onChange={(e) => { setPeriod(Number(e.target.value)); setPage(0); }} slotProps={{ htmlInput: { 'aria-label': 'Period' } }}>{PERIODS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
            <Button variant="outlined" startIcon={<FileDownloadOutlined />} onClick={exportCsv}>Izvezi za Excel</Button>
          </>
        }
      />
      <Box sx={{ display: 'grid', gap: 2, mb: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <Panel title="Prihod po usluzi"><BarList rows={byService.slice(0, 6).map(([label, value]) => ({ label, value }))} format={money} /></Panel>
        <Panel title="Prihod po doktoru"><BarList rows={byDoctor.map(([id, value]) => ({ label: doctorName(findUser(id)), value, color: findUser(id)?.color }))} format={money} /></Panel>
      </Box>
      <Panel title="Računi">
        <Stack direction="row" sx={{ gap: 1, mb: 1, flexWrap: 'wrap' }}>
          {(['all', 'debt', 'partial', 'paid'] as const).map((s) => <Chip key={s} label={s === 'all' ? 'Svi' : PAYMENT_STATUS[s].label} color={status === s ? 'primary' : 'default'} onClick={() => { setStatus(s); setPage(0); }} sx={{ height: 36 }} />)}
        </Stack>
        {rows.length === 0 && <EmptyState icon={<ReceiptLongOutlined />} title="Nema računa za ovaj izbor" />}
        {rows.slice(page * PAGE, page * PAGE + PAGE).map((e) => {
          const s = PAYMENT_STATUS[paymentStatus(e)];
          return (
            <Box key={e.id} sx={{ display: 'grid', gap: { xs: 0.5, md: 2 }, py: 1.5, alignItems: 'center', borderTop: 1, borderColor: 'divider', gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', md: '110px minmax(0, 1.4fr) minmax(0, 1fr) 110px 130px 90px' } }}>
              <Typography variant="body2" color="text.secondary" sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>{shortDate(e.date)}</Typography>
              <Box><Box component={Link} href={`/pacijenti/${e.patientId}/racuni`} sx={{ fontWeight: 700, color: 'text.primary', textDecorationColor: '#9DB0B2' }}>{fullName(findPatient(e.patientId))}</Box><Typography variant="body2" color="text.secondary">{e.title}</Typography></Box>
              <Typography variant="body2" sx={{ display: { xs: 'none', md: 'block' } }}>{doctorName(findUser(e.doctorId))}</Typography>
              <Box sx={{ order: { xs: 3, md: 0 } }}><Tag tone={s.tone} label={s.label} /></Box>
              <Typography sx={{ fontWeight: 700, textAlign: 'right' }}>{money(examTotal(e))}</Typography>
              <Box sx={{ order: { xs: 4, md: 0 }, textAlign: 'right' }}>{examDue(e) > 0 && <Button size="small" onClick={() => open({ type: 'payment', examId: e.id })}>Uplata</Button>}</Box>
            </Box>
          );
        })}
        {rows.length > PAGE && <TablePagination component="div" count={rows.length} page={page} rowsPerPage={PAGE} rowsPerPageOptions={[PAGE]} onPageChange={(_, p) => setPage(p)} labelDisplayedRows={({ from, to, count }) => `${from} do ${to} od ${count}`} getItemAriaLabel={(type) => (type === 'next' ? 'Sledeća strana' : 'Prethodna strana')} />}
      </Panel>
    </>
  );
}
