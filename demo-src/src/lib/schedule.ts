import type { Appointment, ClinicSettings } from '@/types';
import { addMinutes, fromMinutes, now, time, toMinutes, weekday } from '@/lib/format';

export const ACTIVE = ['requested', 'confirmed', 'arrived', 'completed'];

/** Radno vreme za dan, ili null ako ordinacija ne radi. */
export const hoursFor = (settings: ClinicSettings, date: string) => {
  const day = settings.hours[weekday(date)];
  return day.open && !settings.holidays.includes(date) ? day : null;
};

export const findConflict = (
  appointments: Appointment[],
  candidate: { id?: string; doctorId: string; patientId?: string; start: string; duration: number },
) => {
  const end = addMinutes(candidate.start, candidate.duration);
  return appointments.find(
    (a) =>
      a.id !== candidate.id &&
      ACTIVE.includes(a.status) &&
      (a.doctorId === candidate.doctorId || a.patientId === candidate.patientId) &&
      a.start < end &&
      addMinutes(a.start, a.duration) > candidate.start,
  );
};

/** Da li termin ceo staje u radno vreme. */
export const fitsHours = (settings: ClinicSettings, start: string, duration: number) => {
  const h = hoursFor(settings, start.slice(0, 10));
  const from = toMinutes(time(start));
  return !!h && from >= toMinutes(h.from) && from + duration <= toMinutes(h.to);
};

export const freeSlots = (
  appointments: Appointment[],
  settings: ClinicSettings,
  { date, ...rest }: { date: string; doctorId: string; patientId?: string; duration: number },
) => {
  const h = hoursFor(settings, date);
  if (!h) return [];
  const slots: string[] = [];
  for (let m = toMinutes(h.from); m + rest.duration <= toMinutes(h.to); m += 30) {
    const start = `${date}T${fromMinutes(m)}`;
    if (start > now() && !findConflict(appointments, { ...rest, start })) slots.push(fromMinutes(m));
  }
  return slots;
};

/** Udeo zauzetog vremena stolica za dan (0 do 1). */
export const occupancy = (appointments: Appointment[], settings: ClinicSettings, date: string) => {
  const h = hoursFor(settings, date);
  if (!h) return 0;
  const booked = appointments
    .filter((a) => a.start.startsWith(date) && ['confirmed', 'arrived', 'completed'].includes(a.status))
    .reduce((s, a) => s + a.duration, 0);
  return Math.min(1, booked / ((toMinutes(h.to) - toMinutes(h.from)) * settings.chairs));
};
