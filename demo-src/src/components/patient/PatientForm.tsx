import { useState } from 'react';
import { Alert, Autocomplete, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import type { PatientRecord } from '@/types';
import { ResponsiveDialog } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { ALLERGIES, CONDITIONS, MEDICATIONS } from '@/lib/dental';
import { today, uid } from '@/lib/format';
import { useRouter } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

type Errors = Partial<Record<'firstName' | 'lastName' | 'birthDate' | 'phone' | 'email' | 'jmbg' | 'doctorIds', string>>;

const validate = (p: PatientRecord): Errors => {
  const e: Errors = {};
  if (!p.firstName.trim()) e.firstName = 'Unesite ime';
  if (!p.lastName.trim()) e.lastName = 'Unesite prezime';
  if (!p.birthDate || p.birthDate > today()) e.birthDate = 'Unesite ispravan datum rođenja';
  if (p.phone.replace(/\D/g, '').length < 8) e.phone = 'Unesite ispravan broj telefona';
  if (p.email && !/^\S+@\S+\.\S+$/.test(p.email)) e.email = 'Email adresa nije ispravna';
  if (p.jmbg && !/^\d{13}$/.test(p.jmbg)) e.jmbg = 'JMBG ima 13 cifara';
  if (!p.doctorIds.length) e.doctorIds = 'Izaberite bar jednog doktora';
  return e;
};

export function PatientForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const { user, doctors, findPatient, actions } = useSession();
  const { toast } = useDialogs();
  const { push } = useRouter();
  const [form, setForm] = useState<PatientRecord>(
    () =>
      findPatient(id ?? '') ?? {
        id: uid('p'), firstName: '', lastName: '', gender: 'Ž', birthDate: '', address: '', city: 'Beograd', phone: '', email: '', jmbg: '',
        emergencyContact: { name: '', relation: '', phone: '' }, allergies: [], conditions: [], medications: [], doctorIds: user.role === 'doctor' ? [user.id] : [],
      },
  );
  const [errors, setErrors] = useState<Errors>({});
  const set = (change: Partial<PatientRecord>) => setForm({ ...form, ...change });
  const field = (name: 'firstName' | 'lastName' | 'birthDate' | 'phone' | 'email' | 'jmbg' | 'address' | 'city') => ({
    id: `pacijent-${name}`, value: form[name] ?? '', fullWidth: true,
    onChange: (e: { target: { value: string } }) => set({ [name]: e.target.value }),
    error: !!errors[name as keyof Errors], helperText: errors[name as keyof Errors],
  });
  const tags = (name: 'allergies' | 'conditions' | 'medications', label: string, options: string[]) => (
    <Autocomplete multiple freeSolo options={options} value={form[name]} onChange={(_, v) => set({ [name]: v })} renderInput={(params) => <TextField {...params} label={label} helperText="Izaberite sa liste ili upišite i potvrdite tasterom Enter" />} />
  );
  const contact = (change: Partial<PatientRecord['emergencyContact']>) => set({ emergencyContact: { ...form.emergencyContact, ...change } });

  const submit = () => {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    actions.savePatient(form);
    toast(id ? 'Podaci pacijenta su sačuvani.' : 'Karton je otvoren.');
    onClose();
    if (!id) push(`/pacijenti/${form.id}`);
  };

  const grid = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } };
  return (
    <ResponsiveDialog title={id ? 'Podaci pacijenta' : 'Novi pacijent'} maxWidth="md" onClose={onClose} actions={<><Button onClick={onClose}>Odustani</Button><Button variant="contained" onClick={submit}>{id ? 'Sačuvaj' : 'Otvori karton'}</Button></>}>
      <Stack sx={{ gap: 3 }}>
        {Object.keys(errors).length > 0 && <Alert severity="error">Proverite označena polja.</Alert>}
        <Box sx={grid}>
          <TextField label="Ime" required {...field('firstName')} />
          <TextField label="Prezime" required {...field('lastName')} />
          <TextField label="Datum rođenja" type="date" required {...field('birthDate')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField select label="Pol" value={form.gender} onChange={(e) => set({ gender: e.target.value as 'M' | 'Ž' })}><MenuItem value="Ž">Ženski</MenuItem><MenuItem value="M">Muški</MenuItem></TextField>
          <TextField label="Telefon" type="tel" required {...field('phone')} />
          <TextField label="Email" type="email" {...field('email')} />
          <TextField label="Adresa" {...field('address')} />
          <TextField label="Grad" {...field('city')} />
          <TextField label="JMBG (opciono)" {...field('jmbg')} slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 13 } }} />
          <Autocomplete multiple options={doctors} value={doctors.filter((d) => form.doctorIds.includes(d.id))} disabled={user.role !== 'admin'} getOptionLabel={doctorName} getOptionKey={(d) => d.id} onChange={(_, v) => set({ doctorIds: v.map((d) => d.id) })} renderInput={(params) => <TextField {...params} label="Dodeljeni doktori" error={!!errors.doctorIds} helperText={errors.doctorIds ?? (user.role === 'admin' ? undefined : 'Dodelu menja vlasnik ordinacije')} />} />
        </Box>
        <Box>
          <Typography variant="h6" sx={{ mb: 1.5 }}>Medicinska anamneza</Typography>
          <Stack sx={{ gap: 2 }}>
            {tags('allergies', 'Alergije', ALLERGIES)}
            {tags('conditions', 'Sistemske i hronične bolesti', CONDITIONS)}
            {tags('medications', 'Trenutna terapija', MEDICATIONS)}
          </Stack>
        </Box>
        <Box>
          <Typography variant="h6" sx={{ mb: 1.5 }}>Kontakt za hitne slučajeve</Typography>
          <Box sx={{ ...grid, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' } }}>
            <TextField label="Ime i prezime" value={form.emergencyContact.name} onChange={(e) => contact({ name: e.target.value })} />
            <TextField label="Srodstvo" value={form.emergencyContact.relation} onChange={(e) => contact({ relation: e.target.value })} />
            <TextField label="Telefon" type="tel" value={form.emergencyContact.phone} onChange={(e) => contact({ phone: e.target.value })} />
          </Box>
        </Box>
      </Stack>
    </ResponsiveDialog>
  );
}
