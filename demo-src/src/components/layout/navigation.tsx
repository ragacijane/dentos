import type { ReactNode } from 'react';
import { AssignmentIndOutlined, CalendarMonthOutlined, DashboardOutlined, GroupsOutlined, HomeOutlined, ImageOutlined, MedicationOutlined, PaymentsOutlined, PeopleAltOutlined, PersonOutlined, SellOutlined, SettingsOutlined } from '@mui/icons-material';
import type { Role } from '@/types';

export interface NavItem {
  href: string;
  label: string;
  /** Kraći naziv za donju traku na telefonu */
  short?: string;
  icon: ReactNode;
}
const appointments = { href: '/termini', label: 'Termini', icon: <CalendarMonthOutlined /> };
const patients = { href: '/pacijenti', label: 'Pacijenti', icon: <PeopleAltOutlined /> };
const myRecord = { href: '/karton', label: 'Moj karton', icon: <AssignmentIndOutlined /> };

export const NAVIGATION: Record<Role, NavItem[]> = {
  admin: [
    { href: '/', label: 'Kontrolna tabla', short: 'Tabla', icon: <DashboardOutlined /> },
    appointments,
    patients,
    { href: '/finansije', label: 'Finansije', icon: <PaymentsOutlined /> },
    { href: '/cenovnik', label: 'Cenovnik', icon: <SellOutlined /> },
    { href: '/tim', label: 'Doktori', icon: <GroupsOutlined /> },
    { href: '/podesavanja', label: 'Podešavanja', icon: <SettingsOutlined /> },
    myRecord,
  ],
  doctor: [
    { href: '/', label: 'Moj dan', icon: <DashboardOutlined /> },
    appointments,
    patients,
    { href: '/terapije', label: 'Terapije', icon: <MedicationOutlined /> },
    myRecord,
  ],
  patient: [
    { href: '/', label: 'Početna', icon: <HomeOutlined /> },
    { ...myRecord, short: 'Karton' },
    { href: '/snimci', label: 'Snimci', icon: <ImageOutlined /> },
    { href: '/profil', label: 'Profil', icon: <PersonOutlined /> },
  ],
};
export const isActive = (path: string, href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));
