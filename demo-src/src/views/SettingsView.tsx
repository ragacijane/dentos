import { useState } from 'react';
import { Box, Button, Chip, Stack, Switch, TextField, Typography } from '@mui/material';
import type { ClinicSettings, WorkingDay } from '@/types';
import { TimeSelect } from '@/components/common/TimeSelect';
import { PageHeader, Panel } from '@/components/common/ui';
import { DAYS, shortDate, today } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export function SettingsView() {
  const { state, actions } = useSession();
  const { toast } = useDialogs();
  const [form, setForm] = useState<ClinicSettings>(state.settings);
  const [holiday, setHoliday] = useState('');
  const changed = JSON.stringify(form) !== JSON.stringify(state.settings);
  const badHours = form.hours.some((h) => h.open && h.from >= h.to);
  const setDay = (index: number, change: Partial<WorkingDay>) => setForm({ ...form, hours: form.hours.map((h, i) => (i === index ? { ...h, ...change } : h)) });
  const text = (key: 'name' | 'address' | 'phone' | 'email', label: string) => <TextField id={`ordinacija-${key}`} label={label} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />;
  return (
    <>
      <PageHeader title="Podešavanja" actions={<Button variant="contained" disabled={!changed || badHours} onClick={() => { actions.saveSettings(form); toast('Podešavanja su sačuvana.'); }}>Sačuvaj izmene</Button>} />
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' } }}>
        <Panel title="Radno vreme">
          {form.hours.map((h, i) => (
            <Box key={DAYS[i]} sx={{ display: 'grid', alignItems: 'center', gap: 1, py: 0.75, minHeight: 56, gridTemplateColumns: { xs: '52px minmax(0, 1fr) minmax(0, 1fr)', sm: '52px 120px 130px 130px' } }}>
              <Switch checked={h.open} onChange={() => setDay(i, { open: !h.open })} slotProps={{ input: { 'aria-label': `${DAYS[i]}, radni dan` } }} />
              <Typography sx={{ gridColumn: { xs: '2 / -1', sm: 'auto' } }}>{DAYS[i]}{!h.open && ', ne radi'}</Typography>
              {h.open && (
                <>
                  <TimeSelect size="small" value={h.from} error={h.from >= h.to} onChange={(from) => setDay(i, { from })} slotProps={{ htmlInput: { 'aria-label': `${DAYS[i]}, od` } }} sx={{ gridColumn: { xs: 2, sm: 'auto' } }} />
                  <TimeSelect size="small" value={h.to} error={h.from >= h.to} onChange={(to) => setDay(i, { to })} slotProps={{ htmlInput: { 'aria-label': `${DAYS[i]}, do` } }} />
                </>
              )}
            </Box>
          ))}
          {badHours && <Typography color="error" variant="body2">Kraj radnog vremena mora biti posle početka.</Typography>}
        </Panel>
        <Stack sx={{ gap: 2 }}>
          <Panel title="Ordinacija">
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              {text('name', 'Naziv')}{text('address', 'Adresa')}{text('phone', 'Telefon')}{text('email', 'Email')}
              <TextField label="Broj stolica" type="number" value={form.chairs} onChange={(e) => setForm({ ...form, chairs: Math.max(1, Number(e.target.value)) })} helperText="Ulazi u računanje popunjenosti" />
            </Box>
          </Panel>
          <Panel title="Neradni dani">
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mb: 2 }}>
              {form.holidays.filter((d) => d >= today()).sort().map((d) => <Chip key={d} label={shortDate(d)} onDelete={() => setForm({ ...form, holidays: form.holidays.filter((x) => x !== d) })} />)}
            </Stack>
            <Stack direction="row" sx={{ gap: 1 }}>
              <TextField size="small" type="date" value={holiday} onChange={(e) => setHoliday(e.target.value)} slotProps={{ htmlInput: { 'aria-label': 'Novi neradni dan' } }} />
              <Button variant="outlined" disabled={!holiday || form.holidays.includes(holiday)} onClick={() => { setForm({ ...form, holidays: [...form.holidays, holiday] }); setHoliday(''); }}>Dodaj</Button>
            </Stack>
          </Panel>
        </Stack>
      </Box>
    </>
  );
}
