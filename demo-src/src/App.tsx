import { CssBaseline, GlobalStyles, ThemeProvider } from '@mui/material';
import { DialogHost } from '@/components/common/DialogHost';
import { PageHeader } from '@/components/common/ui';
import { ImageGallery } from '@/components/imaging/ImageGallery';
import { AppShell } from '@/components/layout/AppShell';
import { RouterProvider, useRouter } from '@/lib/router';
import { DemoStoreProvider, useSession, useStore } from '@/store/DemoStore';
import { theme } from '@/theme';
import { AdminDashboard } from '@/views/AdminDashboard';
import { AppointmentsView } from '@/views/AppointmentsView';
import { DoctorDashboard } from '@/views/DoctorDashboard';
import { FinanceView } from '@/views/FinanceView';
import { LoginView } from '@/views/LoginView';
import { PatientHome } from '@/views/PatientHome';
import { PatientsView } from '@/views/PatientsView';
import { PriceListView } from '@/views/PriceListView';
import { ProfileView } from '@/views/ProfileView';
import { RecordView } from '@/views/RecordView';
import { SettingsView } from '@/views/SettingsView';
import { TeamView } from '@/views/TeamView';
import { TherapiesView } from '@/views/TherapiesView';

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles
        styles={{
          '.print-only': { display: 'none' },
          '@page': { margin: '16mm' },
          '@media print': { '#root, .MuiDialog-root, .MuiPopover-root': { display: 'none !important' }, '.print-only': { display: 'block' }, body: { background: '#fff' } },
          '@media (prefers-reduced-motion: reduce)': { '*': { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' } },
        }}
      />
      <RouterProvider>
        <DemoStoreProvider>
          <Root />
        </DemoStoreProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}

function Root() {
  const { user } = useStore();
  if (!user) return <LoginView />;
  return (
    <DialogHost key={user.id}>
      <AppShell>
        <Screen />
      </AppShell>
    </DialogHost>
  );
}

/** Putanje. U Next.js svaka grana postaje page.tsx, a provera role ide u middleware ili layout. */
function Screen() {
  const { user } = useSession();
  const { path } = useRouter();
  const [section, id, tab] = path.split('/').slice(1);
  const staff = user.role !== 'patient';
  const admin = user.role === 'admin';

  if (section === 'karton') return <RecordView patientId={user.patientId} tab={id} basePath="/karton" />;
  if (section === 'termini' && staff) return <AppointmentsView />;
  if (section === 'pacijenti' && staff) return id ? <RecordView key={id} patientId={id} tab={tab} basePath={`/pacijenti/${id}`} /> : <PatientsView />;
  if (section === 'terapije' && user.role === 'doctor') return <TherapiesView />;
  if (section === 'finansije' && admin) return <FinanceView />;
  if (section === 'cenovnik' && admin) return <PriceListView />;
  if (section === 'tim' && admin) return <TeamView />;
  if (section === 'podesavanja' && admin) return <SettingsView />;
  if (section === 'snimci' && !staff) return <><PageHeader title="Snimci" subtitle="Dodirnite snimak da ga uvećate ili preuzmete" /><ImageGallery patientId={user.patientId} /></>;
  if (section === 'profil' && !staff) return <ProfileView />;
  return admin ? <AdminDashboard /> : staff ? <DoctorDashboard /> : <PatientHome />;
}
