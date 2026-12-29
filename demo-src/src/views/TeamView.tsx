import { useState } from 'react';
import { Box, Button, FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material';
import { EditOutlined, PersonAddAlt } from '@mui/icons-material';
import type { User } from '@/types';
import { PageHeader, Panel, PersonAvatar, ResponsiveDialog, Tag } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { now, plural, today, uid } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export function TeamView() {
  const { state, actions } = useSession();
  const { toast } = useDialogs();
  const [editing, setEditing] = useState<User | null>(null);
  const doctors = state.users.filter((u) => u.role === 'doctor');
  const create = () => setEditing({ id: uid('u'), role: 'doctor', firstName: '', lastName: '', email: '', phone: '', specialty: '', license: '', color: '#2B62B8', chair: `Stolica ${doctors.length + 1}`, active: true, patientId: uid('p') });
  const text = (key: 'firstName' | 'lastName' | 'email' | 'phone' | 'specialty' | 'license' | 'chair', label: string) => <TextField id={`doktor-${key}`} label={label} value={editing?.[key] ?? ''} onChange={(e) => setEditing({ ...editing!, [key]: e.target.value })} />;
  const upcoming = (id: string) => state.appointments.filter((a) => a.doctorId === id && a.start > now() && ['requested', 'confirmed'].includes(a.status)).length;

  const toggle = (d: User) => {
    actions.saveUser({ ...d, active: !d.active });
    toast(d.active ? `Nalog je isključen.${upcoming(d.id) ? ` Ostaje ${plural(upcoming(d.id), ['termin', 'termina', 'termina'])} za preraspodelu.` : ''}` : 'Nalog je ponovo aktivan.', d.active ? 'info' : 'success');
  };
  return (
    <>
      <PageHeader title="Doktori" subtitle="Nalozi i pristup sistemu" actions={<Button variant="contained" startIcon={<PersonAddAlt />} onClick={create}>Novi doktor</Button>} />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' } }}>
        {doctors.map((d) => (
          <Panel key={d.id}>
            <Stack direction="row" sx={{ gap: 2, alignItems: 'flex-start' }}>
              <PersonAvatar person={d} color={d.color} size={52} />
              <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="h6" component="h2">{doctorName(d)}</Typography><Typography variant="body2" color="text.secondary">{d.specialty}</Typography></Box>
              {!d.active && <Tag label="Neaktivan" />}
            </Stack>
            <Typography variant="body2" sx={{ mt: 2 }}>{d.phone}<br />{d.email}<br />{[d.license && `Licenca ${d.license}`, d.chair].filter(Boolean).join(', ')}</Typography>
            <Typography variant="body2" sx={{ mt: 1.5 }}>
              {plural(state.patients.filter((p) => p.doctorIds.includes(d.id)).length, ['pacijent', 'pacijenta', 'pacijenata'])}, {plural(state.appointments.filter((a) => a.doctorId === d.id && a.start.startsWith(today()) && !['cancelled', 'requested'].includes(a.status)).length, ['termin', 'termina', 'termina'])} danas
            </Typography>
            <Stack direction="row" sx={{ mt: 1.5, justifyContent: 'space-between', alignItems: 'center' }}>
              <FormControlLabel control={<Switch checked={d.active} onChange={() => toggle(d)} />} label="Aktivan nalog" />
              <Button startIcon={<EditOutlined />} onClick={() => setEditing(d)}>Izmeni</Button>
            </Stack>
          </Panel>
        ))}
      </Box>
      {editing && (
        <ResponsiveDialog title="Nalog doktora" onClose={() => setEditing(null)} actions={<><Button onClick={() => setEditing(null)}>Odustani</Button><Button variant="contained" disabled={!editing.firstName.trim() || !editing.lastName.trim()} onClick={() => { actions.saveUser(editing); setEditing(null); toast('Nalog je sačuvan. Doktor se pojavljuje i na ekranu za prijavu.'); }}>Sačuvaj</Button></>}>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            {text('firstName', 'Ime')}{text('lastName', 'Prezime')}{text('email', 'Email')}{text('phone', 'Telefon')}{text('specialty', 'Specijalnost')}{text('license', 'Broj licence')}{text('chair', 'Radno mesto')}
            <TextField label="Boja u kalendaru" type="color" value={editing.color} onChange={(e) => setEditing({ ...editing, color: e.target.value })} />
          </Box>
        </ResponsiveDialog>
      )}
    </>
  );
}
