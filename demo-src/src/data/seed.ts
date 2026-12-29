/**
 * Izmišljeni podaci za demo. Datumi se računaju u odnosu na današnji dan,
 * pa raspored uvek izgleda živo. U produkciji ovo zamenjuje baza.
 */
import type {
  Appointment, Attachment, BillItem, DemoState, Examination, PatientRecord, Service, TeethChart, Therapy, ToothStatus, ToothWork, User,
} from '@/types';
import { addDays, addMinutes, fromMinutes, now, today, toMinutes, weekday } from '@/lib/format';
import { DRUGS, examTotal } from '@/lib/dental';
import { findConflict } from '@/lib/schedule';

export const STATE_VERSION = 1;

/** Generator sa fiksnim semenom: isti podaci pri svakom resetu. */
const random = (() => {
  let s = 20261;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
});

/* ---------- Korisnici ---------- */
const users: User[] = [
  { id: 'u-jelena', role: 'admin', firstName: 'Jelena', lastName: 'Stanković', email: 'jelena@dentos.example', phone: '+381 64 555 0101', active: true, patientId: 'p-jelena' },
  { id: 'u-elena', role: 'doctor', firstName: 'Elena', lastName: 'Jovanović', email: 'elena@dentos.example', phone: '+381 64 555 0102', specialty: 'Endodoncija i konzervativa', license: 'LKS-10428', color: '#00897B', chair: 'Stolica 1', active: true, patientId: 'p-elena' },
  { id: 'u-nikola', role: 'doctor', firstName: 'Nikola', lastName: 'Petrović', email: 'nikola@dentos.example', phone: '+381 64 555 0103', specialty: 'Oralna hirurgija i implantologija', license: 'LKS-09317', color: '#7A5AC8', chair: 'Stolica 2', active: true, patientId: 'p-nikola' },
  { id: 'u-ana', role: 'doctor', firstName: 'Ana', lastName: 'Kostić', email: 'ana@dentos.example', phone: '+381 64 555 0104', specialty: 'Dečja i preventivna stomatologija', license: 'LKS-11860', color: '#C96F12', chair: 'Stolica 3', active: true, patientId: 'p-ana' },
  { id: 'u-milan', role: 'patient', firstName: 'Milan', lastName: 'Petrović', email: 'milan@posta.example', phone: '+381 64 555 0111', active: true, patientId: 'p-milan' },
  { id: 'u-marko', role: 'patient', firstName: 'Marko', lastName: 'Jovanović', email: 'marko@posta.example', phone: '+381 64 555 0112', active: true, patientId: 'p-marko' },
  { id: 'u-dragica', role: 'patient', firstName: 'Dragica', lastName: 'Simić', email: 'dragica@posta.example', phone: '+381 64 555 0113', active: true, patientId: 'p-dragica' },
];

/* ---------- Cenovnik ---------- */
const service = (id: string, category: string, name: string, price: number, duration: number): Service => ({ id, category, name, price, duration, active: true });
const services: Service[] = [
  service('s-pregled', 'Dijagnostika', 'Stomatološki pregled', 2500, 30),
  service('s-kontrola', 'Dijagnostika', 'Kontrolni pregled', 0, 30),
  service('s-rtg', 'Dijagnostika', 'RTG snimak zuba', 1000, 30),
  service('s-opt', 'Dijagnostika', 'Ortopantomogram (OPT)', 2500, 30),
  service('s-kamenac', 'Preventiva', 'Uklanjanje kamenca i poliranje', 4500, 30),
  service('s-zalivanje', 'Preventiva', 'Zalivanje fisura', 2500, 30),
  service('s-kompozit', 'Konzervativa', 'Kompozitni ispun', 6000, 60),
  service('s-mlecni', 'Konzervativa', 'Ispun mlečnog zuba', 3500, 30),
  service('s-endo1', 'Endodoncija', 'Lečenje kanala, jednokoreni zub', 9000, 60),
  service('s-endo2', 'Endodoncija', 'Lečenje kanala, višekoreni zub', 14000, 90),
  service('s-ekstrakcija', 'Hirurgija', 'Ekstrakcija zuba', 5000, 30),
  service('s-umnjak', 'Hirurgija', 'Hirurško vađenje umnjaka', 15000, 60),
  service('s-implant', 'Hirurgija', 'Ugradnja implanta', 85000, 90),
  service('s-krunica', 'Protetika', 'Keramička krunica', 32000, 60),
  service('s-beljenje', 'Estetika', 'Beljenje zuba', 22000, 90),
];
const bill = (...ids: string[]): BillItem[] =>
  ids.map((id) => {
    const s = services.find((x) => x.id === id)!;
    return { serviceId: id, name: s.name, price: s.price, qty: 1 };
  });

/* ---------- Pacijenti ---------- */
const person = (id: string, firstName: string, lastName: string, gender: 'M' | 'Ž', birthDate: string, extra: Partial<PatientRecord> = {}): PatientRecord => ({
  id, firstName, lastName, gender, birthDate,
  address: 'Bulevar oslobođenja 12', city: 'Beograd', phone: '+381 64 555 0100', email: '',
  emergencyContact: { name: '', relation: '', phone: '' },
  allergies: [], conditions: [], medications: [], doctorIds: ['u-elena'], ...extra,
});
const childBirth = `${Number(today().slice(0, 4)) - 7}-04-18`;

const namedPatients: PatientRecord[] = [
  person('p-milan', 'Milan', 'Petrović', 'M', '1984-05-14', {
    userId: 'u-milan', address: 'Kralja Petra 45', phone: '+381 64 555 0111', email: 'milan@posta.example',
    emergencyContact: { name: 'Jovana Petrović', relation: 'supruga', phone: '+381 64 555 0121' },
    allergies: ['Penicilin'], conditions: ['Hipertenzija', 'Blaga astma'],
    notes: [
      { id: 'b-1', text: 'Izražen strah od igle. Najaviti anesteziju i dati mu vremena.', important: true, authorId: 'u-elena', createdAt: `${addDays(today(), -11)}T16:50` },
      { id: 'b-2', text: 'Odgovaraju mu jutarnji termini, radi u smenama.', important: false, authorId: 'u-jelena', createdAt: `${addDays(today(), -30)}T10:15` },
    ],
    doctorIds: ['u-elena', 'u-nikola'],
  }),
  person('p-marko', 'Marko', 'Jovanović', 'M', '1993-09-02', {
    userId: 'u-marko', address: 'Vojvode Stepe 210', phone: '+381 64 555 0112', email: 'marko@posta.example',
    emergencyContact: { name: 'Mirjana Jovanović', relation: 'majka', phone: '+381 64 555 0122' }, doctorIds: ['u-nikola'],
  }),
  person('p-dragica', 'Dragica', 'Simić', 'Ž', '1957-02-23', {
    userId: 'u-dragica', address: 'Glavna 18', city: 'Zemun', phone: '+381 64 555 0113', email: 'dragica@posta.example',
    emergencyContact: { name: 'Igor Simić', relation: 'sin', phone: '+381 64 555 0123' },
    allergies: ['Lidokain'], conditions: ['Kardiovaskularno oboljenje', 'Dijabetes melitus'], medications: ['Antikoagulantna terapija'], doctorIds: ['u-nikola', 'u-elena'],
  }),
  person('p-sofija', 'Sofija', 'Ilić', 'Ž', childBirth, {
    address: 'Cara Dušana 71', phone: '+381 64 555 0114',
    emergencyContact: { name: 'Tamara Ilić', relation: 'majka', phone: '+381 64 555 0114' }, doctorIds: ['u-ana'],
  }),
  person('p-jelena', 'Jelena', 'Stanković', 'Ž', '1979-11-08', { userId: 'u-jelena', phone: '+381 64 555 0101', email: 'jelena@dentos.example', doctorIds: ['u-elena'] }),
  person('p-elena', 'Elena', 'Jovanović', 'Ž', '1988-03-30', { userId: 'u-elena', phone: '+381 64 555 0102', email: 'elena@dentos.example', doctorIds: ['u-nikola'] }),
  person('p-nikola', 'Nikola', 'Petrović', 'M', '1981-07-19', { userId: 'u-nikola', phone: '+381 64 555 0103', email: 'nikola@dentos.example', allergies: ['Lateks'], doctorIds: ['u-elena'] }),
  person('p-ana', 'Ana', 'Kostić', 'Ž', '1991-12-05', { userId: 'u-ana', phone: '+381 64 555 0104', email: 'ana@dentos.example', doctorIds: ['u-elena'] }),
];

const MALE = ['Stefan', 'Nemanja', 'Luka', 'Petar', 'Dušan', 'Vladimir', 'Aleksandar', 'Bojan', 'Goran', 'Filip'];
const FEMALE = ['Ivana', 'Milica', 'Vesna', 'Katarina', 'Tijana', 'Marija', 'Snežana', 'Jovana', 'Nataša', 'Teodora'];
const LAST = ['Đorđević', 'Nikolić', 'Popović', 'Lukić', 'Pavlović', 'Savić', 'Ristić', 'Todorović', 'Živković', 'Marković', 'Stojanović', 'Milošević', 'Vasić'];
const STREETS = ['Nemanjina', 'Takovska', 'Ustanička', 'Požeška', 'Cvijićeva', 'Jurija Gagarina', 'Mihajla Pupina', 'Dunavska'];

/* ---------- Šabloni pregleda ---------- */
interface Template {
  title: string;
  services: string[];
  diagnosis: string;
  description: string;
  materials: string[];
  plan: string;
  teeth: number[];
  status: ToothStatus;
}
const TEMPLATES: Template[] = [
  { title: 'Kompozitni ispun', services: ['s-kompozit'], diagnosis: 'Karijes srednje dubine', description: 'Uklonjen karijes, postavljen kompozitni ispun u slojevima. Okluzija proverena.', materials: ['Koferdam', 'Nanohibridni kompozit', 'Adheziv'], plan: 'Kontrola za 6 meseci.', teeth: [14, 15, 16, 24, 26, 36, 37, 46, 47], status: 'filling' },
  { title: 'Uklanjanje kamenca', services: ['s-pregled', 's-kamenac'], diagnosis: 'Supragingivalni kamenac, blagi gingivitis', description: 'Ultrazvučno uklanjanje kamenca i poliranje. Data uputstva za higijenu.', materials: ['Pasta za poliranje'], plan: 'Ponoviti za 6 meseci.', teeth: [], status: 'healthy' },
  { title: 'Kontrolni pregled', services: ['s-kontrola'], diagnosis: 'Bez novih nalaza', description: 'Pregled svih zuba i mekih tkiva. Stanje stabilno.', materials: [], plan: 'Redovna kontrola za 6 meseci.', teeth: [], status: 'healthy' },
  { title: 'Lečenje kanala', services: ['s-rtg', 's-endo1'], diagnosis: 'Hronični pulpitis', description: 'Instrumentacija i definitivna opturacija kanala, kontrolni snimak uredan.', materials: ['Koferdam', 'Gutaperka', 'Natrijum-hipohlorit'], plan: 'Definitivni ispun na sledećoj poseti.', teeth: [11, 12, 21, 22, 34, 44], status: 'treated' },
  { title: 'Ekstrakcija zuba', services: ['s-rtg', 's-ekstrakcija'], diagnosis: 'Zub nije za konzervativno lečenje', description: 'Atraumatska ekstrakcija u lokalnoj anesteziji. Koagulum formiran.', materials: ['Artikain 4%'], plan: 'Kontrola rane za 7 dana.', teeth: [18, 28, 38, 48], status: 'extracted' },
  { title: 'Keramička krunica', services: ['s-krunica'], diagnosis: 'Opsežan gubitak zubne supstance', description: 'Cementirana keramička krunica. Kontaktne tačke i okluzija usklađeni.', materials: ['Litijum-disilikat', 'Smolasti cement'], plan: 'Kontrola za 3 meseca.', teeth: [16, 26, 36, 46], status: 'crown' },
];
const ASSISTANTS = ['Sanja Mitić', 'Maja Rakić', 'Tanja Babić'];

const drug = (id: string, name: string, over: Partial<Therapy> = {}): Therapy => {
  const d = DRUGS.find((x) => x.name === name)!;
  return { id, medication: d.name, dosage: d.dosage, everyHours: d.everyHours, days: d.days, instructions: d.instructions, ...over };
};
const file = (id: string, type: Attachment['type'], title: string, uploadedAt: string, tooth?: number): Attachment => ({ id, type, title, uploadedAt, tooth });
const work = (tooth: number, status: ToothStatus, surfaces: ToothWork['surfaces'] = []): ToothWork => ({ tooth, status, surfaces });

const blankExam = {
  assistant: ASSISTANTS[0], type: 'scheduled', status: 'completed', diagnosis: '', description: '', materials: [], plan: '', teeth: [], attachments: [], therapies: [], advice: '', items: [], discount: 0, payments: [],
} satisfies Partial<Examination>;

export function createSeed(): DemoState {
  const rnd = random();
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const t = today();

  const year = Number(t.slice(0, 4));
  const settings: DemoState['settings'] = {
    name: 'DentOS ordinacija', address: 'Makedonska 22, Beograd', phone: '+381 11 555 0100', email: 'info@dentos.example', chairs: 3,
    hours: Array.from({ length: 7 }, (_, i) => ({ open: i < 6, from: '09:00', to: i === 5 ? '14:00' : '18:00' })),
    holidays: [year, year + 1].flatMap((y) => [`${y}-01-01`, `${y}-01-02`, `${y}-01-07`, `${y}-02-15`, `${y}-02-16`, `${y}-05-01`, `${y}-05-02`, `${y}-11-11`]),
  };
  const isOpen = (d: string) => settings.hours[weekday(d)].open && !settings.holidays.includes(d);
  /** n-ti radni dan od danas, unapred ili unazad */
  const workday = (n: number) => {
    let d = t;
    for (let left = Math.abs(n); left > 0; ) {
      d = addDays(d, Math.sign(n));
      if (isOpen(d)) left--;
    }
    return d;
  };

  /* Nasumični pacijenti */
  const doctorIds = ['u-elena', 'u-nikola', 'u-ana'];
  const extras = Array.from({ length: 60 }, (_, i) => {
    const male = rnd() < 0.5;
    const first = (male ? MALE : FEMALE)[i % 10];
    const last = LAST[(i * 5 + Math.floor(i / 10)) % LAST.length];
    return person(`p-${100 + i}`, first, last, male ? 'M' : 'Ž', `${1950 + Math.floor(rnd() * 55)}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`, {
      address: `${pick(STREETS)} ${1 + Math.floor(rnd() * 120)}`,
      phone: `+381 64 555 ${String(200 + i).padStart(4, '0')}`,
      doctorIds: [doctorIds[i % 3]],
      allergies: rnd() < 0.12 ? [pick(['Penicilin', 'NSAIL analgetici', 'Lateks'])] : [],
      conditions: rnd() < 0.2 ? [pick(['Hipertenzija', 'Dijabetes melitus', 'Blaga astma'])] : [],
    });
  });
  const patients = [...namedPatients, ...extras].map((p) => structuredClone(p));

  const exams: Examination[] = [];
  const makeExam = (patient: PatientRecord, date: string, n: number): Examination => {
    const tpl = rnd() < 0.7 ? TEMPLATES[Math.floor(rnd() * 3)] : pick(TEMPLATES);
    const tooth = tpl.teeth.length ? pick(tpl.teeth) : 0;
    const exam: Examination = {
      ...blankExam, id: `e-${n}`, patientId: patient.id, doctorId: patient.doctorIds[0], assistant: pick(ASSISTANTS), date,
      type: tpl.title === 'Kontrolni pregled' ? 'control' : rnd() < 0.12 ? 'emergency' : 'scheduled',
      title: tpl.title, diagnosis: tpl.diagnosis, description: tpl.description, materials: tpl.materials, plan: tpl.plan,
      teeth: tooth ? [work(tooth, tpl.status, tpl.status === 'filling' ? ['O', pick(['M', 'D'])] : [])] : [],
      items: bill(...tpl.services),
    };
    const total = examTotal(exam);
    const luck = rnd();
    if (total && luck > 0.08) {
      exam.payments = [{ date: date.slice(0, 10), amount: luck < 0.18 ? Math.round(total / 2 / 500) * 500 : total, method: rnd() < 0.55 ? 'kartica' : 'gotovina' }];
    }
    return exam;
  };

  /* Istorija: oko dva pregleda dnevno u poslednjih šest meseci */
  let n = 1;
  for (let back = 185; back >= 4; back--) {
    const d = addDays(t, -back);
    if (!isOpen(d)) continue;
    for (let k = rnd() < 0.55 ? 2 : 1; k > 0; k--) exams.push(makeExam(pick(extras), `${d}T${fromMinutes(540 + Math.floor(rnd() * 8) * 60)}`, n++));
  }

  /* Raspored: ručno postavljeni termini, pa popuna ostatka */
  const appointments: Appointment[] = [];
  let a = 1;
  const book = (patientId: string, doctorId: string, date: string, at: string, serviceId: string, status: Appointment['status'] = 'confirmed', note = '') => {
    const duration = services.find((s) => s.id === serviceId)!.duration;
    const item: Appointment = { id: `a-${a}`, patientId, doctorId, start: `${date}T${at}`, duration, serviceId, status, note };
    if (findConflict(appointments, item) || toMinutes(at) + duration > toMinutes(settings.hours[weekday(date)].to)) return;
    a++;
    appointments.push(item);
  };
  const first = isOpen(t) ? t : workday(1);
  const milanNext = workday(2);
  book('p-milan', 'u-elena', milanNext, '10:00', 's-endo2', 'confirmed', 'Treća poseta, opturacija kanala na zubu 16.');
  book('p-dragica', 'u-nikola', first, '13:00', 's-pregled', 'confirmed', 'Kontrola implanta. Proveriti INR pre intervencije.');
  book('p-sofija', 'u-ana', first, '11:00', 's-mlecni', 'confirmed', 'Dolazi sa mamom.');
  book('p-marko', 'u-nikola', workday(4), '12:00', 's-kamenac', 'requested', 'Odgovara mi i kasnije tokom dana.');
  book('p-103', 'u-elena', workday(3), '15:00', 's-pregled', 'requested', 'Osetljivost na hladno, donja leva strana.');
  book('p-jelena', 'u-elena', workday(6), '09:00', 's-kontrola');
  book('p-elena', 'u-nikola', workday(5), '09:30', 's-kamenac');

  const density = [5, 4, 4, 3, 2, 2, 1, 1, 1];
  const fill = (d: string, perDoctor: number) =>
    doctorIds.forEach((doctorId) => {
      for (let k = 0; k < perDoctor; k++) {
        const own = extras.filter((p) => p.doctorIds.includes(doctorId) && appointments.filter((x) => x.patientId === p.id).length < (k < 2 ? 2 : 1));
        if (!own.length) return;
        book(pick(own).id, doctorId, d, fromMinutes(540 + Math.floor(rnd() * 16) * 30), pick(['s-pregled', 's-kamenac', 's-kompozit', 's-kompozit', 's-endo2', 's-krunica']));
      }
    });
  if (isOpen(t)) fill(t, density[0] + 2);
  density.slice(1).forEach((count, i) => fill(workday(i + 1), count + 1));
  [-1, -2, -3].forEach((back) => fill(workday(back), 4));

  /* Prošli termini postaju završeni i dobijaju pregled */
  appointments.forEach((item) => {
    if (item.status !== 'confirmed') return;
    if (addMinutes(item.start, item.duration) <= now()) {
      item.status = 'completed';
      exams.push(makeExam(patients.find((p) => p.id === item.patientId)!, item.start, n++));
    } else if (item.start <= now()) item.status = 'arrived';
  });

  /* Ručno napisani kartoni */
  const m1 = workday(-9);
  const m2 = workday(-2);
  const paid = (date: string, amount: number): Examination['payments'] => [{ date: date.slice(0, 10), amount, method: 'kartica' }];
  exams.push(
    {
      ...blankExam, id: 'e-milan-2', patientId: 'p-milan', doctorId: 'u-elena', date: `${m2}T10:00`, status: 'inProgress', title: 'Lečenje kanala, druga poseta',
      diagnosis: 'Duboki karijes sa zahvaćenom pulpom, zub 16',
      description: 'Mehanička i hemijska obrada tri kanala. Postavljen medikamentni uložak kalcijum-hidroksida i privremeni ispun. Bol znatno smanjen u odnosu na prvu posetu.',
      materials: ['Koferdam', 'Kalcijum-hidroksid', 'Natrijum-hipohlorit', 'Privremeni ispun'], plan: 'Treća poseta: opturacija kanala, zatim keramička krunica.',
      teeth: [work(16, 'treated', ['O', 'D'])],
      attachments: [file('f-1', 'RTG', 'RTG zuba 16, radna dužina', m2, 16)],
      therapies: [drug('t-1', 'Klindamicin 300 mg', { days: 9 }), drug('t-2', 'Hlorheksidin 0,12%', { days: 9 }), drug('t-3', 'Paracetamol 500 mg')],
      advice: 'Ne žvakati na desnoj strani dok se ne postavi definitivni ispun. Javiti se ako se pojavi otok.',
      items: bill('s-endo2', 's-rtg'), payments: paid(m2, 8000),
    },
    {
      ...blankExam, id: 'e-milan-1', patientId: 'p-milan', doctorId: 'u-elena', date: `${m1}T16:30`, type: 'emergency', title: 'Hitan prijem zbog bola',
      diagnosis: 'Akutni pulpitis, zub 16', description: 'Spontani noćni bol gore desno. Otvorena komora pulpe, uklonjen inficirani sadržaj, postavljen medikamentni uložak.',
      materials: ['Artikain 4%', 'Koferdam', 'Privremeni ispun'], plan: 'Nastaviti lečenje kanala za nedelju dana.', teeth: [work(16, 'caries', ['O', 'D'])],
      attachments: [file('f-2', 'OPT', 'Ortopantomogram', m1), file('f-3', 'Photo', 'Zub 16 pre tretmana', m1, 16)],
      items: bill('s-pregled', 's-opt'), payments: paid(m1, 5000),
    },
    {
      ...blankExam, id: 'e-milan-0', patientId: 'p-milan', doctorId: 'u-nikola', date: `${addDays(t, -236)}T12:00`, title: 'Implant u regiji 46', diagnosis: 'Bezubost regije 46',
      description: 'Ugrađen implant 4,1 × 10 mm, primarna stabilnost 35 Ncm. Postavljen zatvarač.', materials: ['Artikain 4%', 'Titanijumski implant'], plan: 'Protetska faza posle tri meseca.',
      teeth: [work(46, 'implant')], attachments: [file('f-4', 'CBCT', 'CBCT donje vilice', addDays(t, -240))], items: bill('s-implant'), discount: 10, payments: paid(addDays(t, -236), 76500),
    },
    {
      ...blankExam, id: 'e-milan-00', patientId: 'p-milan', doctorId: 'u-elena', date: `${addDays(t, -402)}T11:00`, title: 'Kompozitni ispuni', diagnosis: 'Karijes, zubi 25 i 36',
      description: 'Dva kompozitna ispuna u jednoj poseti.', materials: ['Koferdam', 'Nanohibridni kompozit'], plan: 'Kontrola za 6 meseci.', teeth: [work(25, 'filling', ['O', 'M']), work(36, 'filling', ['O'])], items: bill('s-kompozit', 's-kompozit'), payments: paid(addDays(t, -402), 12000),
    },
    {
      ...blankExam, id: 'e-marko-1', patientId: 'p-marko', doctorId: 'u-nikola', date: `${addDays(t, -66)}T09:30`, title: 'Kompozitni ispun', diagnosis: 'Karijes, zub 14',
      description: 'Kompozitna plomba na zubu 14. Kontrola i skidanje kamenca za 6 meseci.', materials: ['Koferdam', 'Nanohibridni kompozit'], plan: 'Kontrola za 6 meseci.', teeth: [work(14, 'filling', ['O', 'M'])],
      attachments: [file('f-5', 'OPT', 'Ortopantomogram', addDays(t, -66)), file('f-6', 'RTG', 'RTG zuba 14', addDays(t, -66), 14)], therapies: [drug('t-4', 'Hlorheksidin 0,12%')], items: bill('s-kompozit', 's-rtg'), payments: paid(addDays(t, -66), 3000),
    },
    {
      ...blankExam, id: 'e-marko-0', patientId: 'p-marko', doctorId: 'u-nikola', date: `${addDays(t, -231)}T14:00`, title: 'Uklanjanje kamenca', diagnosis: 'Supragingivalni kamenac', description: 'Uklonjen kamenac, poliranje.', materials: ['Pasta za poliranje'], plan: 'Kontrola za 6 meseci.', items: bill('s-kamenac'), payments: paid(addDays(t, -231), 4500),
    },
    {
      ...blankExam, id: 'e-dragica-1', patientId: 'p-dragica', doctorId: 'u-nikola', date: `${addDays(t, -95)}T10:00`, title: 'Krunice na implantima', diagnosis: 'Protetska faza nakon implantacije',
      description: 'Postavljene dve keramičke krunice na implantima u regijama 36 i 46.', materials: ['Cirkonijum', 'Protetski zavrtanj'], plan: 'Kontrola implanta za 3 meseca.', teeth: [work(36, 'implant'), work(46, 'implant')],
      attachments: [file('f-7', 'OPT', 'Kontrolni ortopantomogram', addDays(t, -95))], items: bill('s-krunica', 's-krunica'), discount: 15, payments: paid(addDays(t, -95), 30000),
    },
    {
      ...blankExam, id: 'e-sofija-1', patientId: 'p-sofija', doctorId: 'u-ana', date: `${addDays(t, -120)}T10:00`, title: 'Ispun mlečnog zuba', diagnosis: 'Karijes mlečnog molara, zub 75', description: 'Uklonjen karijes i postavljen ispun. Odlična saradnja.', materials: ['Glasjonomer cement'], plan: 'Zalivanje fisura prvih stalnih molara.', teeth: [work(75, 'filling', ['O'])], items: bill('s-mlecni'), payments: paid(addDays(t, -120), 3500),
    },
    {
      ...blankExam, id: 'e-jelena-1', patientId: 'p-jelena', doctorId: 'u-elena', date: `${addDays(t, -180)}T09:00`, title: 'Kompozitni ispun', diagnosis: 'Karijes, zub 24', description: 'Kompozitni ispun u dva sloja.', materials: ['Nanohibridni kompozit'], plan: 'Kontrola za 6 meseci.', teeth: [work(24, 'filling', ['O'])], attachments: [file('f-8', 'OPT', 'Ortopantomogram', addDays(t, -180))], items: bill('s-kompozit'), discount: 100,
    },
    {
      ...blankExam, id: 'e-elena-1', patientId: 'p-elena', doctorId: 'u-nikola', date: `${addDays(t, -150)}T15:00`, title: 'Vađenje umnjaka', diagnosis: 'Impaktiran umnjak 38', description: 'Hirurško vađenje umnjaka, postavljena dva šava.', materials: ['Artikain 4%', 'Resorptivni konac'], plan: 'Zaraslo uredno.', teeth: [work(38, 'extracted')], items: bill('s-umnjak'), discount: 100,
    },
  );
  exams.sort((x, y) => y.date.localeCompare(x.date));

  /* Odontogram je zbir svih zahvata, od najstarijeg ka najnovijem */
  const teeth: Record<string, TeethChart> = {};
  [...exams].reverse().forEach((e) => {
    const chart = (teeth[e.patientId] ??= {});
    e.teeth.forEach((w) => {
      chart[w.tooth] = {
        status: w.status, updatedAt: e.date.slice(0, 10),
        surfaces: Object.fromEntries(w.surfaces.map((s) => [s, w.status === 'caries' ? 'caries' : 'filling'])),
      };
    });
  });
  const mark = (patientId: string, tooth: number, status: ToothStatus, back: number, notes?: string, surfaces: TeethChart[number]['surfaces'] = {}) => {
    (teeth[patientId] ??= {})[tooth] = { status, surfaces, notes, updatedAt: addDays(t, -back) };
  };
  teeth['p-milan'][16].notes = 'Lečenje u toku, kanali MB, DB i P.';
  mark('p-milan', 47, 'caries', 9, 'Početni karijes, planirati ispun.', { O: 'caries' });
  mark('p-milan', 18, 'extracted', 900);
  mark('p-milan', 28, 'extracted', 900);
  mark('p-milan', 11, 'crown', 700, 'Keramička krunica posle traume.');
  [17, 18, 28, 38, 48, 25].forEach((x) => mark('p-dragica', x, 'extracted', 2000));
  [14, 26].forEach((x) => mark('p-dragica', x, 'crown', 1200));
  mark('p-dragica', 44, 'treated', 800);
  mark('p-sofija', 84, 'caries', 120, 'Planiran ispun.', { O: 'caries', D: 'caries' });
  mark('p-sofija', 51, 'extracted', 200, 'Prirodna smena zuba.');
  mark('p-sofija', 61, 'extracted', 180, 'Prirodna smena zuba.');

  const perio: DemoState['perio'] = {
    'p-milan': {
      17: { depth: [3, 2, 3, 3, 2, 4], bleeding: [false, false, false, false, false, true] },
      16: { depth: [4, 3, 5, 4, 3, 5], bleeding: [true, false, true, false, false, true] },
      15: { depth: [2, 2, 3, 3, 2, 3], bleeding: [false, false, false, false, false, false] },
    },
  };

  const note = (id: string, userId: string, text: string, detail: string, href: string, back = 0) => ({ id, userId, text, detail, href, createdAt: `${addDays(t, -back)}T08:15`, read: back > 2 });
  return {
    version: STATE_VERSION, seededOn: t, users: structuredClone(users), patients, teeth, perio, exams, appointments, services: structuredClone(services), settings,
    notifications: [
      note('n-1', 'u-jelena', 'Novi zahtevi za termin', 'Dva pacijenta čekaju potvrdu termina.', '/termini'),
      note('n-2', 'u-elena', 'Novi zahtev za termin', 'Pacijent se žali na osetljivost na hladno.', '/termini'),
      note('n-3', 'u-nikola', 'Novi zahtev za termin', 'Marko Jovanović traži uklanjanje kamenca.', '/termini'),
      note('n-4', 'u-milan', 'Termin je potvrđen', 'Dr Elena Jovanović vas očekuje na nastavku lečenja.', '/', 1),
      note('n-5', 'u-milan', 'Dodat je novi nalaz', 'Lečenje kanala, druga poseta.', '/karton/pregledi', 1),
      note('n-6', 'u-marko', 'Vreme je za kontrolu', 'Preporučeno je uklanjanje kamenca na 6 meseci.', '/', 3),
    ],
    doses: { [`t-1|${t}|07:00`]: true },
  };
}
