/**
 * Stanje demoa. Čuva se u localStorage, bez servera.
 *
 * Svaka funkcija u `actions` odgovara jednoj budućoj API ruti ili server akciji.
 * Komponente koriste samo useStore(), pa pri prelasku na pravi backend
 * menja se ovaj fajl, a ne ekrani.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  Appointment, ClinicSettings, DemoState, Examination, Notification, PatientRecord, PaymentMethod, PerioTooth, Service, ToothState, User,
} from '@/types';
import { createSeed, STATE_VERSION } from '@/data/seed';
import { doctorName, doctorsOf } from '@/lib/access';
import { daysBetween, friendlyDate, fullName, money, now, time, today, uid } from '@/lib/format';

const STATE_KEY = 'dentos-demo-state';
const USER_KEY = 'dentos-demo-user';

const load = (): DemoState => {
  try {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY) ?? 'null') as DemoState | null;
    // Posle nedelju dana raspored bi bio prazan, pa se podaci prave ispočetka.
    if (saved?.version === STATE_VERSION && daysBetween(saved.seededOn, today()) < 7) return saved;
  } catch {
    /* oštećen zapis ili blokiran localStorage */
  }
  return createSeed();
};
const readUserId = () => {
  try {
    return localStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
};

/** Unosi novi element ili menja postojeći sa istim id-jem. */
const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];

const notify = (state: DemoState, userIds: (string | undefined)[], text: string, detail: string, href: string): Notification[] => [
  ...[...new Set(userIds)].filter((id): id is string => !!id).map((userId) => ({ id: uid('n'), userId, text, detail, href, createdAt: now(), read: false })),
  ...state.notifications,
];
const accountOf = (state: DemoState, patientId: string) => state.users.find((u) => u.patientId === patientId)?.id;
const adminsOf = (state: DemoState) => state.users.filter((u) => u.role === 'admin').map((u) => u.id);
const assignDoctor = (patients: PatientRecord[], patientId: string, doctorId: string) =>
  patients.map((p) => (p.id === patientId && !p.doctorIds.includes(doctorId) ? { ...p, doctorIds: [...p.doctorIds, doctorId] } : p));

function createActions(set: (fn: (s: DemoState) => DemoState) => void) {
  return {
    savePatient: (patient: PatientRecord) => set((s) => ({ ...s, patients: upsert(s.patients, patient) })),

    /** Menja i korisnika i osnovne podatke u njegovom kartonu. */
    saveUser: (user: User) =>
      set((s) => {
        const contact = { firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone };
        const existing = s.patients.find((p) => p.id === user.patientId);
        const record: PatientRecord = existing
          ? { ...existing, ...contact }
          : { ...contact, id: user.patientId, userId: user.id, gender: 'Ž', birthDate: '1990-01-01', address: '', city: 'Beograd', emergencyContact: { name: '', relation: '', phone: '' }, allergies: [], conditions: [], medications: [], doctorIds: [] };
        const users = s.users.some((u) => u.id === user.id) ? s.users.map((u) => (u.id === user.id ? user : u)) : [...s.users, user];
        return { ...s, users, patients: upsert(s.patients, record) };
      }),

    saveTooth: (patientId: string, tooth: number, change: Partial<ToothState>) =>
      set((s) => {
        const chart = s.teeth[patientId] ?? {};
        const current = chart[tooth] ?? { status: 'healthy', surfaces: {}, updatedAt: '' };
        return { ...s, teeth: { ...s.teeth, [patientId]: { ...chart, [tooth]: { ...current, ...change, updatedAt: today() } } } };
      }),

    savePerio: (patientId: string, tooth: number, value: PerioTooth) =>
      set((s) => ({ ...s, perio: { ...s.perio, [patientId]: { ...s.perio[patientId], [tooth]: value } } })),

    /** Upisuje pregled, osvežava odontogram, zatvara termin i obaveštava pacijenta. */
    saveExam: (exam: Examination, appointmentId?: string) =>
      set((s) => {
        const isNew = !s.exams.some((e) => e.id === exam.id);
        const chart = { ...s.teeth[exam.patientId] };
        exam.teeth.forEach((w) => {
          const mark = w.status === 'caries' ? 'caries' : 'filling';
          const base = w.status === 'caries' || w.status === 'filling' ? chart[w.tooth]?.surfaces : {};
          chart[w.tooth] = {
            ...chart[w.tooth], status: w.status, updatedAt: exam.date.slice(0, 10),
            surfaces: { ...base, ...Object.fromEntries(w.surfaces.map((x) => [x, mark])) },
          };
        });
        return {
          ...s,
          exams: upsert(s.exams, exam).sort((a, b) => b.date.localeCompare(a.date)),
          teeth: { ...s.teeth, [exam.patientId]: chart },
          patients: assignDoctor(s.patients, exam.patientId, exam.doctorId),
          appointments: s.appointments.map((a) => (a.id === appointmentId ? { ...a, status: 'completed' } : a)),
          notifications: isNew ? notify(s, [accountOf(s, exam.patientId)], 'Dodat je novi nalaz', exam.title, '/karton/pregledi') : s.notifications,
        };
      }),

    addPayment: (examId: string, amount: number, method: PaymentMethod) =>
      set((s) => {
        const exam = s.exams.find((e) => e.id === examId)!;
        return {
          ...s,
          exams: s.exams.map((e) => (e.id === examId ? { ...e, payments: [...e.payments, { date: today(), amount, method }] } : e)),
          notifications: notify(s, [accountOf(s, exam.patientId)], 'Uplata je evidentirana', `${money(amount)}, ${exam.title}`, '/karton/racuni'),
        };
      }),

    saveAppointment: (appointment: Appointment) =>
      set((s) => {
        const before = s.appointments.find((a) => a.id === appointment.id);
        const patient = s.patients.find((p) => p.id === appointment.patientId);
        const doctor = s.users.find((u) => u.id === appointment.doctorId);
        const when = `${friendlyDate(appointment.start)} u ${time(appointment.start)}`;
        const account = accountOf(s, appointment.patientId);
        let notifications = s.notifications;
        if (appointment.status === 'requested' && !before) {
          notifications = notify(s, [appointment.doctorId, ...adminsOf(s)], 'Novi zahtev za termin', `${fullName(patient)}, ${when}`, '/termini');
        } else if (appointment.status === 'confirmed' && (before?.status !== 'confirmed' || before.start !== appointment.start)) {
          const text = before && before.status !== 'requested' ? 'Termin je pomeren' : 'Termin je potvrđen';
          notifications = notify(s, [account], text, `${doctorName(doctor)}, ${when}`, '/');
        } else if (appointment.status === 'cancelled' && before?.status !== 'cancelled') {
          notifications = notify(s, [account, appointment.doctorId], 'Termin je otkazan', `${fullName(patient)}, ${when}`, account ? '/' : '/termini');
        }
        return {
          ...s, notifications, appointments: upsert(s.appointments, appointment),
          patients: appointment.status === 'confirmed' ? assignDoctor(s.patients, appointment.patientId, appointment.doctorId) : s.patients,
        };
      }),

    saveService: (service: Service) =>
      set((s) => ({ ...s, services: s.services.some((x) => x.id === service.id) ? s.services.map((x) => (x.id === service.id ? service : x)) : [...s.services, service] })),
    saveSettings: (settings: ClinicSettings) => set((s) => ({ ...s, settings })),
    markRead: (ids: string[]) => set((s) => ({ ...s, notifications: s.notifications.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)) })),
    toggleDose: (key: string) => set((s) => ({ ...s, doses: { ...s.doses, [key]: !s.doses[key] } })),
    reset: () => set(createSeed),
  };
}

interface Store {
  state: DemoState;
  actions: ReturnType<typeof createActions>;
  user: User | null;
  signIn: (userId: string | null) => void;
}
const StoreContext = createContext<Store | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(load);
  const [userId, setUserId] = useState(readUserId);
  const actions = useMemo(() => createActions(setState), []);
  const warned = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Prepun ili blokiran localStorage: demo radi dalje, ali samo do osvežavanja strane.
      if (!warned.current) console.warn('DentOS demo: izmene neće ostati posle osvežavanja strane.');
      warned.current = true;
    }
  }, [state]);

  const value = useMemo<Store>(
    () => ({
      state, actions,
      user: state.users.find((u) => u.id === userId && u.active) ?? null,
      signIn: (id) => {
        setUserId(id);
        try {
          if (id) localStorage.setItem(USER_KEY, id);
          else localStorage.removeItem(USER_KEY);
        } catch {
          /* bez trajnog čuvanja */
        }
      },
    }),
    [state, actions, userId],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore mora biti unutar DemoStoreProvider');
  return store;
}

/** Za ekrane iza prijave, gde korisnik sigurno postoji. */
export function useSession() {
  const store = useStore();
  if (!store.user) throw new Error('Korisnik nije prijavljen');
  const { state } = store;
  return {
    ...store,
    user: store.user,
    doctors: doctorsOf(state),
    findPatient: (id: string) => state.patients.find((p) => p.id === id),
    findUser: (id: string) => state.users.find((u) => u.id === id),
    findService: (id: string) => state.services.find((s) => s.id === id),
  };
}
