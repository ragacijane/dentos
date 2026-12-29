import { useState } from 'react';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { Logout } from '@mui/icons-material';
import { PageHeader, Panel } from '@/components/common/ui';
import { MedicalAlert } from '@/components/patient/MedicalAlert';
import { examDue } from '@/lib/dental';
import { fullName, longDate, money } from '@/lib/format';
import { Link, useRouter } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

/** Pacijent menja samo kontakt podatke, medicinske unosi ordinacija. */
export function ProfileView() {
  const { state, user, actions, findPatient, signIn } = useSession();
  const { toast } = useDialogs();
  const { push } = useRouter();
  const patient = findPatient(user.patientId)!;
  const [form, setForm] = useState(patient);
  const changed = JSON.stringify(form) !== JSON.stringify(patient);
  const debt = state.exams.filter((e) => e.patientId === patient.id).reduce((s, e) => s + examDue(e), 0);
  const badPhone = form.phone.replace(/\D/g, '').length < 8;
  const contact = (change: Partial<typeof form.emergencyContact>) => setForm({ ...form, emergencyContact: { ...form.emergencyContact, ...change } });
  const save = () => {
    actions.savePatient(form);
    actions.saveUser({ ...user, phone: form.phone, email: form.email });
    toast('Podaci su sačuvani.');
  };
  const grid = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } };
  return (
    <Box sx={{ maxWidth: 820 }}>
      <PageHeader title={fullName(patient)} subtitle={`Rođendan ${longDate(patient.birthDate)}`} />
      <Stack sx={{ gap: 2 }}>
        <Panel title="Kontakt podaci">
          <Box sx={grid}>
            <TextField id="profil-telefon" label="Telefon" type="tel" value={form.phone} error={badPhone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <TextField label="Adresa" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <TextField label="Grad" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </Box>
          <Typography variant="subtitle1" sx={{ mt: 3, mb: 1.5 }}>Kontakt za hitne slučajeve</Typography>
          <Box sx={grid}>
            <TextField label="Ime i prezime" value={form.emergencyContact.name} onChange={(e) => contact({ name: e.target.value })} />
            <TextField label="Telefon" type="tel" value={form.emergencyContact.phone} onChange={(e) => contact({ phone: e.target.value })} />
          </Box>
          <Button variant="contained" disabled={!changed || badPhone} onClick={save} sx={{ mt: 2 }}>Sačuvaj</Button>
        </Panel>
        <Panel title="Medicinski podaci">
          <MedicalAlert patient={patient} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Ove podatke menja ordinacija. Ako nešto nije tačno, recite doktoru ili pozovite {state.settings.phone}.</Typography>
        </Panel>
        <Panel title="Računi" action={<Button component={Link} href="/karton/racuni">Svi računi</Button>}>
          <Typography>{debt ? `Ostaje za plaćanje ${money(debt)}.` : 'Nemate neplaćenih računa.'}</Typography>
        </Panel>
        <Button startIcon={<Logout />} onClick={() => { push('/'); signIn(null); }} sx={{ alignSelf: 'flex-start' }}>Odjavi se</Button>
      </Stack>
    </Box>
  );
}
