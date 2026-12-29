import type { DemoState, PatientRecord, Role, User } from '@/types';

export const ROLE_LABEL: Record<Role, string> = { admin: 'Vlasnik', doctor: 'Doktor', patient: 'Pacijent' };

/**
 * Pravila pristupa iz predloga (poglavlje 2). U produkciji ista pravila
 * moraju da se sprovode na serveru, ovo je samo prikaz.
 */
export const canEditRecord = (user: User, patient: PatientRecord) =>
  user.patientId !== patient.id && (user.role === 'admin' || (user.role === 'doctor' && patient.doctorIds.includes(user.id)));

export const canViewRecord = (user: User, patient: PatientRecord) => user.patientId === patient.id || canEditRecord(user, patient);

export const visiblePatients = (state: DemoState, user: User) => state.patients.filter((p) => canEditRecord(user, p));

export const visibleAppointments = (state: DemoState, user: User) =>
  state.appointments.filter((a) => user.role === 'admin' || (user.role === 'doctor' ? a.doctorId === user.id : a.patientId === user.patientId));

export const doctorsOf = (state: DemoState) => state.users.filter((u) => u.role === 'doctor' && u.active);
export const doctorName = (u?: User) => (u ? `Dr ${u.firstName} ${u.lastName}` : 'Nepoznat doktor');
