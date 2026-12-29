import type {
  AppointmentStatus, AttachmentType, Examination, PaymentStatus, PatientRecord, Surface, TeethChart, Therapy, ToothState, ToothStatus, TreatmentStatus, VisitType,
} from '@/types';
import { addDays, fromMinutes, today } from '@/lib/format';

/* ---------- FDI numeracija ---------- */
export type Dentition = 'permanent' | 'primary';
export type Arch = 'upper' | 'lower';

const down = (q: number, n: number) => Array.from({ length: n }, (_, i) => q * 10 + n - i);
const up = (q: number, n: number) => Array.from({ length: n }, (_, i) => q * 10 + i + 1);

/** Kvadranti onim redom kojim se vide na ekranu (pacijentova desna strana je levo). */
export const QUADRANTS: Record<Dentition, Record<Arch, [number[], number[]]>> = {
  permanent: { upper: [down(1, 8), up(2, 8)], lower: [down(4, 8), up(3, 8)] },
  primary: { upper: [down(5, 5), up(6, 5)], lower: [down(8, 5), up(7, 5)] },
};

export type ToothKind = 'central' | 'incisor' | 'canine' | 'premolar' | 'molar';
export const quadrant = (t: number) => Math.floor(t / 10);
export const isPrimary = (t: number) => quadrant(t) > 4;
export const isUpper = (t: number) => [1, 2, 5, 6].includes(quadrant(t));
export const isRightSide = (t: number) => [1, 4, 5, 8].includes(quadrant(t));
export const toothKind = (t: number): ToothKind => {
  const n = t % 10;
  if (n === 1) return isUpper(t) ? 'central' : 'incisor';
  if (n === 2) return 'incisor';
  if (n === 3) return 'canine';
  return n <= 5 && !isPrimary(t) ? 'premolar' : 'molar';
};
export const toothName = (t: number) => {
  const n = t % 10;
  const position = `${isUpper(t) ? 'Gornji' : 'Donji'} ${isRightSide(t) ? 'desni' : 'levi'}`;
  const names = isPrimary(t)
    ? ['centralni sekutić', 'bočni sekutić', 'očnjak', 'prvi molar', 'drugi molar']
    : ['centralni sekutić', 'bočni sekutić', 'očnjak', 'prvi premolar', 'drugi premolar', 'prvi molar', 'drugi molar', 'treći molar'];
  return `${position} ${isPrimary(t) ? 'mlečni ' : ''}${names[n - 1]}`;
};

/* ---------- Statusi ---------- */
export const TOOTH_STATUS: Record<ToothStatus, { label: string; color: string; soft: string }> = {
  healthy: { label: 'Zdrav', color: '#5E7478', soft: '#EDF2F2' },
  caries: { label: 'Karijes', color: '#C62F3B', soft: '#FBE7E8' },
  filling: { label: 'Kompozitni ispun', color: '#2B62B8', soft: '#E4EDFA' },
  crown: { label: 'Keramička krunica', color: '#8F6400', soft: '#FAF0D3' },
  implant: { label: 'Implant', color: '#6947B8', soft: '#EEE8FA' },
  extracted: { label: 'Ekstrahovan', color: '#53686C', soft: '#E4EAEA' },
  treated: { label: 'Lečen koren', color: '#A83E86', soft: '#F9E6F2' },
};
export const TOOTH_STATUSES = Object.keys(TOOTH_STATUS) as ToothStatus[];
export const HEALTHY: ToothState = { status: 'healthy', surfaces: {}, updatedAt: '' };
export const getTooth = (chart: TeethChart | undefined, t: number): ToothState => chart?.[t] ?? HEALTHY;

export const SURFACES: Surface[] = ['M', 'O', 'D', 'V', 'L'];
export const surfaceName = (s: Surface, tooth: number) =>
  ({
    M: 'mezijalna',
    D: 'distalna',
    O: tooth % 10 <= 3 ? 'incizalna' : 'okluzalna',
    V: 'vestibularna',
    L: isUpper(tooth) ? 'palatinalna' : 'lingvalna',
  })[s];

export const VISIT_TYPE: Record<VisitType, string> = { control: 'Kontrola', emergency: 'Hitan prijem', scheduled: 'Zakazana terapija' };
export const TREATMENT_STATUS: Record<TreatmentStatus, { label: string; tone: 'info' | 'success' }> = {
  inProgress: { label: 'U toku', tone: 'info' },
  completed: { label: 'Završeno', tone: 'success' },
};
export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: 'success' | 'warning' | 'error' | 'default' }> = {
  paid: { label: 'Plaćeno', tone: 'success' },
  partial: { label: 'Avans', tone: 'warning' },
  debt: { label: 'Dugovanje', tone: 'error' },
  free: { label: 'Bez naplate', tone: 'default' },
};
export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; tone: 'success' | 'warning' | 'error' | 'info' | 'default' | 'primary' }> = {
  requested: { label: 'Zahtev', tone: 'warning' },
  confirmed: { label: 'Potvrđen', tone: 'primary' },
  arrived: { label: 'U čekaonici', tone: 'info' },
  completed: { label: 'Završen', tone: 'success' },
  cancelled: { label: 'Otkazan', tone: 'default' },
  noshow: { label: 'Nije došao', tone: 'error' },
};
export const ATTACHMENT_TYPE: Record<AttachmentType, string> = { RTG: 'RTG zuba', OPT: 'Ortopantomogram', CBCT: 'CBCT presek', Photo: 'Fotografija' };

/* ---------- Finansije pregleda ---------- */
export const examTotal = (e: Pick<Examination, 'items' | 'discount'>) =>
  Math.round(e.items.reduce((s, i) => s + i.price * i.qty, 0) * (1 - e.discount / 100));
export const examPaid = (e: Pick<Examination, 'payments'>) => e.payments.reduce((s, p) => s + p.amount, 0);
export const examDue = (e: Examination) => Math.max(0, examTotal(e) - examPaid(e));
export const paymentStatus = (e: Pick<Examination, 'items' | 'discount' | 'payments'>): PaymentStatus => {
  const total = examTotal(e);
  const paid = examPaid(e);
  return total === 0 ? 'free' : paid >= total ? 'paid' : paid > 0 ? 'partial' : 'debt';
};

/* ---------- Terapija ---------- */
export const frequencyLabel = (t: Pick<Therapy, 'everyHours'>) => (t.everyHours ? `na ${t.everyHours} h` : 'po potrebi');
export const therapyEnd = (t: Therapy, startDate: string) => addDays(startDate, t.days - 1);
export const isTherapyActive = (t: Therapy, startDate: string) =>
  startDate.slice(0, 10) <= today() && therapyEnd(t, startDate) >= today();
/** Vremena doza u toku dana, npr. na 8 h -> 07:00, 15:00, 23:00 */
export const doseTimes = (t: Therapy) => {
  if (!t.everyHours) return [];
  const first = { 6: 6, 8: 7, 12: 8, 24: 9 }[t.everyHours] ?? 8;
  return Array.from({ length: Math.floor(24 / t.everyHours) }, (_, i) => (first + i * t.everyHours) % 24)
    .sort((a, b) => a - b)
    .map((h) => fromMinutes(h * 60));
};

/* ---------- Bezbednosna provera lekova (demo pravila, nije klinička baza) ---------- */
export const ALLERGIES = ['Penicilin', 'Lidokain', 'Artikain', 'NSAIL analgetici', 'Lateks'];
export const CONDITIONS = ['Hipertenzija', 'Dijabetes melitus', 'Kardiovaskularno oboljenje', 'Poremećaj koagulacije', 'Blaga astma', 'Trudnoća'];
export const MEDICATIONS = ['Antikoagulantna terapija', 'Bisfosfonati', 'Imunosupresivi'];

export interface Drug {
  name: string;
  dosage: string;
  everyHours: number;
  days: number;
  instructions: string;
  /** Oznake iz anamneze koje traže upozorenje */
  forbidden?: string[];
  caution?: string[];
}
export const DRUGS: Drug[] = [
  { name: 'Amoksicilin 500 mg', dosage: '1 kapsula', everyHours: 8, days: 7, instructions: 'Popiti celu kutiju, i kada tegobe prestanu.', forbidden: ['Penicilin'] },
  { name: 'Amoksicilin sa klavulanskom kiselinom 875/125 mg', dosage: '1 tableta', everyHours: 12, days: 7, instructions: 'Uzimati na početku obroka.', forbidden: ['Penicilin'] },
  { name: 'Klindamicin 300 mg', dosage: '1 kapsula', everyHours: 8, days: 7, instructions: 'Uzimati sa punom čašom vode.' },
  { name: 'Ibuprofen 400 mg', dosage: '1 tableta', everyHours: 8, days: 3, instructions: 'Uzimati posle jela.', forbidden: ['NSAIL analgetici'], caution: ['Antikoagulantna terapija', 'Poremećaj koagulacije', 'Blaga astma', 'Kardiovaskularno oboljenje', 'Trudnoća'] },
  { name: 'Paracetamol 500 mg', dosage: '1 tableta', everyHours: 0, days: 5, instructions: 'Najviše 4 tablete dnevno.' },
  { name: 'Hlorheksidin 0,12%', dosage: '10 ml za ispiranje', everyHours: 12, days: 7, instructions: 'Ispirati 30 sekundi, ne gutati.' },
];
export const checkDrug = (drugName: string, p: PatientRecord): { level: 'forbidden' | 'caution'; tags: string[] } | null => {
  const drug = DRUGS.find((d) => d.name === drugName);
  const tags = [...p.allergies, ...p.conditions, ...p.medications];
  const forbidden = drug?.forbidden?.filter((t) => tags.includes(t)) ?? [];
  if (forbidden.length) return { level: 'forbidden', tags: forbidden };
  const caution = drug?.caution?.filter((t) => tags.includes(t)) ?? [];
  return caution.length ? { level: 'caution', tags: caution } : null;
};
export const hasMedicalRisk = (p: PatientRecord) => p.allergies.length + p.conditions.length + p.medications.length > 0;
