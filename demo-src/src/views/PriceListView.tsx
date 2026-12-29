import { useState } from 'react';
import { Autocomplete, Box, Button, IconButton, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material';
import { Add, EditOutlined } from '@mui/icons-material';
import type { Service } from '@/types';
import { PageHeader, Panel, ResponsiveDialog } from '@/components/common/ui';
import { money, uid } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export function PriceListView() {
  const { state, actions } = useSession();
  const { toast } = useDialogs();
  const [editing, setEditing] = useState<Service | null>(null);
  const categories = [...new Set(state.services.map((s) => s.category))];
  const invalid = !editing?.name.trim() || !editing.category.trim() || editing.price < 0;
  const submit = () => {
    actions.saveService(editing!);
    setEditing(null);
    toast('Cenovnik je sačuvan. Nova cena važi za naredne preglede.');
  };
  return (
    <>
      <PageHeader title="Cenovnik" subtitle="Isključena usluga se ne nudi pri zakazivanju i obračunu" actions={<Button variant="contained" startIcon={<Add />} onClick={() => setEditing({ id: uid('s'), name: '', category: categories[0], price: 0, duration: 30, active: true })}>Nova usluga</Button>} />
      <Box sx={{ columns: { xs: 1, lg: 2 }, columnGap: 2 }}>
        {categories.map((c) => (
          <Panel key={c} title={c} sx={{ mb: 2, breakInside: 'avoid' }}>
            {state.services.filter((s) => s.category === c).map((s) => (
              <Stack key={s.id} direction="row" sx={{ alignItems: 'center', gap: 1, py: 0.75, borderTop: 1, borderColor: 'divider' }}>
                <Box sx={{ flex: 1, minWidth: 0, opacity: s.active ? 1 : 0.55 }}><Typography sx={{ fontWeight: 600 }}>{s.name}</Typography><Typography variant="caption" color="text.secondary">{s.duration} min</Typography></Box>
                <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{s.price ? money(s.price) : 'Bez naplate'}</Typography>
                <Switch checked={s.active} onChange={() => actions.saveService({ ...s, active: !s.active })} slotProps={{ input: { 'aria-label': `Aktivna usluga: ${s.name}` } }} />
                <IconButton onClick={() => setEditing(s)} aria-label={`Izmeni: ${s.name}`}><EditOutlined /></IconButton>
              </Stack>
            ))}
          </Panel>
        ))}
      </Box>
      {editing && (
        <ResponsiveDialog title="Usluga" maxWidth="xs" onClose={() => setEditing(null)} actions={<><Button onClick={() => setEditing(null)}>Odustani</Button><Button variant="contained" disabled={invalid} onClick={submit}>Sačuvaj</Button></>}>
          <Stack sx={{ gap: 2 }}>
            <TextField id="usluga-naziv" label="Naziv" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            <Autocomplete freeSolo options={categories} inputValue={editing.category} onInputChange={(_, v) => setEditing({ ...editing, category: v })} renderInput={(params) => <TextField {...params} label="Kategorija" />} />
            <TextField id="usluga-cena" label="Cena (RSD)" type="number" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} />
            <TextField select label="Trajanje" value={editing.duration} onChange={(e) => setEditing({ ...editing, duration: Number(e.target.value) })}>{[15, 30, 45, 60, 90, 120].map((m) => <MenuItem key={m} value={m}>{m} min</MenuItem>)}</TextField>
          </Stack>
        </ResponsiveDialog>
      )}
    </>
  );
}
