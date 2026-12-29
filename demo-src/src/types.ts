/**
 * Domenski tipovi. Prate entitete iz predloga (poglavlje 6), pa mogu direktno
 * da posluže kao osnova za Prisma šemu i API ugovore u Next.js projektu.
 */
export type Role = 'admin' | 'doctor' | 'patient';

export interface User {
  id: string;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** Samo za doktore */
  specialty?: string;
  license?: string;
  color?: string;
  chair?: string;
  active: boolean;
  /** Svaki korisnik ima i sopstveni karton */
  patientId: string;
}

/** Interna napomena ordinacije, pacijent je ne vidi. U produkciji je API ne šalje pacijentu. */
export interface PatientNote {
  id: string;
  text: string;
  important: boolean;
  authorId: string;
  createdAt: string;
}

export interface PatientRecord {
  id: string;
  userId?: string;
  firstName: string;
  lastName: string;
  gender: 'M' | 'Ž';
  birthDate: string; // YYYY-MM-DD
  address: string;
  city: string;
  phone: string;
  email: string;
  jmbg?: string;
  emergencyContact: { name: string; relation: string; phone: string };
  allergies: string[];
  conditions: string[];
  medications: string[];
  notes?: PatientNote[];
  /** Doktori kojima je karton dodeljen */
  doctorIds: string[];
}

export type ToothStatus = 'healthy' | 'caries' | 'filling' | 'crown' | 'implant' | 'extracted' | 'treated';
/** Mezijalna, distalna, okluzalna, vestibularna, lingvalna (palatinalna) */
export type Surface = 'M' | 'D' | 'O' | 'V' | 'L';
export type SurfaceStatus = 'caries' | 'filling';

export interface ToothState {
  status: ToothStatus;
  surfaces: Partial<Record<Surface, SurfaceStatus>>;
  notes?: string;
  updatedAt: string;
}
/** Ključ je FDI broj zuba. Zub koji nije upisan smatra se zdravim. */
export type TeethChart = Record<number, ToothState>;

export type VisitType = 'control' | 'emergency' | 'scheduled';
export type TreatmentStatus = 'completed' | 'inProgress';
export type PaymentStatus = 'paid' | 'partial' | 'debt' | 'free';
export type PaymentMethod = 'gotovina' | 'kartica' | 'prenos';

export interface ToothWork {
  tooth: number;
  surfaces: Surface[];
  /** Stanje zuba posle zahvata */
  status: ToothStatus;
}
export interface Therapy {
  id: string;
  medication: string;
  dosage: string;
  /** Razmak između doza u satima, 0 znači "po potrebi" */
  everyHours: number;
  days: number;
  instructions: string;
}
export type AttachmentType = 'RTG' | 'OPT' | 'CBCT' | 'Photo';
export interface Attachment {
  id: string;
  type: AttachmentType;
  title: string;
  tooth?: number;
  uploadedAt: string;
  /** Otpremljeni fajl. Kada ga nema, demo iscrtava ilustraciju snimka. */
  url?: string;
}
export interface BillItem {
  serviceId: string;
  name: string;
  price: number;
  qty: number;
}
export interface Payment {
  date: string;
  amount: number;
  method: PaymentMethod;
}
export interface Examination {
  id: string;
  patientId: string;
  doctorId: string;
  assistant: string;
  date: string; // YYYY-MM-DDTHH:mm
  type: VisitType;
  status: TreatmentStatus;
  title: string;
  diagnosis: string;
  description: string;
  materials: string[];
  plan: string;
  teeth: ToothWork[];
  attachments: Attachment[];
  therapies: Therapy[];
  advice: string;
  items: BillItem[];
  discount: number; // procenat
  payments: Payment[];
}

export type AppointmentStatus = 'requested' | 'confirmed' | 'arrived' | 'completed' | 'cancelled' | 'noshow';
export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  start: string; // YYYY-MM-DDTHH:mm
  duration: number; // minuti
  serviceId: string;
  status: AppointmentStatus;
  note: string;
}

export interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  active: boolean;
}

export interface WorkingDay {
  open: boolean;
  from: string;
  to: string;
}
export interface ClinicSettings {
  name: string;
  address: string;
  phone: string;
  email: string;
  chairs: number;
  /** Indeks 0 je ponedeljak */
  hours: WorkingDay[];
  /** Neradni dani, YYYY-MM-DD */
  holidays: string[];
}

export interface Notification {
  id: string;
  userId: string;
  text: string;
  detail: string;
  href: string;
  createdAt: string;
  read: boolean;
}

/** Šest mernih mesta po zubu: MV, V, DV, ML, L, DL */
export interface PerioTooth {
  depth: (number | null)[];
  bleeding: boolean[];
}
export type PerioChartData = Record<number, PerioTooth>;

export interface DemoState {
  version: number;
  seededOn: string;
  users: User[];
  patients: PatientRecord[];
  teeth: Record<string, TeethChart>;
  perio: Record<string, PerioChartData>;
  exams: Examination[];
  appointments: Appointment[];
  services: Service[];
  settings: ClinicSettings;
  notifications: Notification[];
  /** Uzete doze: `${therapyId}|${datum}|${vreme}` */
  doses: Record<string, boolean>;
}
