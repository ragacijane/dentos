import { useMemo, useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import { Alert, Autocomplete, Box, Button, Checkbox, Chip, FormControlLabel, IconButton, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { Add, CloudUploadOutlined, DeleteOutlined, Remove } from '@mui/icons-material';
import type { Attachment, AttachmentType, Examination, PaymentMethod, Surface, TeethChart, Therapy, ToothStatus, VisitType } from '@/types';
import { TimeSelect } from '@/components/common/TimeSelect';
import { ResponsiveDialog } from '@/components/common/ui';
import { ImportantNotes, MedicalAlert } from '@/components/patient/MedicalAlert';
import { Odontogram } from '@/components/odontogram/Odontogram';
import { SurfaceMap } from '@/components/odontogram/Tooth';
import { Xray } from '@/components/imaging/Xray';
import { doctorName } from '@/lib/access';
import { ATTACHMENT_TYPE, checkDrug, DRUGS, examPaid, examTotal, frequencyLabel, getTooth, isPrimary, surfaceName, TOOTH_STATUS, TOOTH_STATUSES, toothName, VISIT_TYPE } from '@/lib/dental';
import { readImage } from '@/lib/files';
import { fullName, money, now, time, today, uid } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

const MATERIALS = ['Koferdam', 'Nanohibridni kompozit', 'Adheziv', 'Glasjonomer cement', 'Artikain 4%', 'Lidokain 2%', 'Kalcijum-hidroksid', 'Natrijum-hipohlorit', 'Gutaperka', 'Privremeni ispun'];

interface Props {
  patientId: string;
  exam?: Examination;
  tooth?: number;
  appointmentId?: string;
  onClose: () => void;
}

/** Unos i izmena pregleda: zubi, nalaz, snimci, terapija i obračun u jednom koraku. */
export function ExamEditor({ patientId, exam, tooth, appointmentId, onClose }: Props) {
  const { state, user, doctors, actions, findPatient } = useSession();
  const { toast } = useDialogs();
  const patient = findPatient(patientId)!;
  const appointment = state.appointments.find((a) => a.id === appointmentId);
  const services = state.services.filter((s) => s.active);

  const [form, setForm] = useState<Examination>(() => {
    if (exam) return exam;
    const service = services.find((s) => s.id === appointment?.serviceId);
    return {
      id: uid('e'), patientId, assistant: '', date: now(), type: 'scheduled', status: 'completed',
      doctorId: appointment?.doctorId ?? (user.role === 'doctor' ? user.id : patient.doctorIds.find((d) => doctors.some((x) => x.id === d)) ?? doctors[0]?.id ?? ''),
      title: service?.name ?? '', diagnosis: '', description: '', materials: [], plan: '',
      teeth: tooth ? [{ tooth, surfaces: [], status: getTooth(state.teeth[patientId], tooth).status }] : [],
      attachments: [], therapies: [], advice: '',
      items: service ? [{ serviceId: service.id, name: service.name, price: service.price, qty: 1 }] : [], discount: 0, payments: [],
    };
  });
  const [payNow, setPayNow] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('kartica');
  const [overrides, setOverrides] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const set = (change: Partial<Examination>) => setForm((f) => ({ ...f, ...change }));

  /* Odontogram u formi prikazuje stanje kakvo će biti posle zahvata. */
  const preview = useMemo<TeethChart>(() => {
    const chart = { ...state.teeth[patientId] };
    form.teeth.forEach((w) => {
      chart[w.tooth] = { ...getTooth(chart, w.tooth), status: w.status, surfaces: Object.fromEntries(w.surfaces.map((s) => [s, w.status === 'caries' ? 'caries' : 'filling'])) };
    });
    return chart;
  }, [form.teeth, patientId, state.teeth]);

  const toggleTooth = (t: number) =>
    set({ teeth: form.teeth.some((w) => w.tooth === t) ? form.teeth.filter((w) => w.tooth !== t) : [...form.teeth, { tooth: t, surfaces: [], status: getTooth(state.teeth[patientId], t).status }] });
  const updateTooth = (t: number, change: { status?: ToothStatus; surfaces?: Surface[] }) => set({ teeth: form.teeth.map((w) => (w.tooth === t ? { ...w, ...change } : w)) });

  const addFiles = async (files: FileList | null) => {
    for (const f of Array.from(files ?? [])) {
      try {
        const url = await readImage(f);
        const attachment: Attachment = { id: uid('f'), type: 'RTG', title: f.name.replace(/\.[^.]+$/, ''), tooth: form.teeth[0]?.tooth, uploadedAt: today(), url };
        setForm((x) => ({ ...x, attachments: [...x.attachments, attachment] }));
      } catch {
        toast(`Fajl ${f.name} nije slika koju pregledač ume da otvori.`, 'error');
      }
    }
  };
  const updateAttachment = (id: string, change: Partial<Attachment>) => set({ attachments: form.attachments.map((a) => (a.id === id ? { ...a, ...change } : a)) });

  const addDrug = (name: string) => {
    const drug = DRUGS.find((d) => d.name === name);
    set({ therapies: [...form.therapies, { id: uid('t'), medication: name, dosage: drug?.dosage ?? '1 tableta', everyHours: drug?.everyHours ?? 8, days: drug?.days ?? 5, instructions: drug?.instructions ?? '' }] });
  };
  const updateTherapy = (id: string, change: Partial<Therapy>) => set({ therapies: form.therapies.map((t) => (t.id === id ? { ...t, ...change } : t)) });

  const total = examTotal(form);
  const paidBefore = examPaid(form);
  const due = Math.max(0, total - paidBefore);
  const payment = Math.min(due, Math.max(0, Number(payNow) || 0));
  const blocked = form.therapies.filter((t) => checkDrug(t.medication, patient)?.level === 'forbidden' && !overrides.includes(t.id));
  const missing = !form.title.trim() || !form.diagnosis.trim() || !form.date;

  const submit = () => {
    setSubmitted(true);
    if (missing || blocked.length) {
      toast(blocked.length ? 'Proverite lek na koji je pacijent alergičan.' : 'Unesite naziv i dijagnozu.', 'error');
      return;
    }
    actions.saveExam({ ...form, payments: payment ? [...form.payments, { date: today(), amount: payment, method }] : form.payments }, appointmentId);
    toast(exam ? 'Izmene pregleda su sačuvane.' : 'Pregled je sačuvan, pacijent ga vidi u svom kartonu.');
    onClose();
  };

  return (
    <ResponsiveDialog
      title={`${exam ? 'Izmena pregleda' : 'Novi pregled'}: ${fullName(patient)}`}
      maxWidth="lg"
      onClose={onClose}
      actions={
        <>
          <Typography sx={{ mr: 'auto', fontWeight: 700 }}>{money(total)}</Typography>
          <Button onClick={onClose}>Odustani</Button>
          <Button variant="contained" onClick={submit}>Sačuvaj pregled</Button>
        </>
      }
    >
      <Stack sx={{ gap: 3.5 }}>
        <Box>
          <ImportantNotes patient={patient} />
          <MedicalAlert patient={patient} />
        </Box>

        <Section title="Poseta">
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, minmax(0, 1fr))' } }}>
            <TextField id="pregled-naziv" label="Naziv zahvata" required value={form.title} onChange={(e) => set({ title: e.target.value })} error={submitted && !form.title.trim()} />
            <Box sx={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 1 }}>
              <TextField label="Datum" type="date" value={form.date.slice(0, 10)} onChange={(e) => e.target.value && set({ date: `${e.target.value}T${time(form.date)}` })} slotProps={{ inputLabel: { shrink: true } }} />
              <TimeSelect label="Vreme" step={15} value={time(form.date)} onChange={(t) => set({ date: `${form.date.slice(0, 10)}T${t}` })} />
            </Box>
            <TextField select label="Tip posete" value={form.type} onChange={(e) => set({ type: e.target.value as VisitType })}>{Object.entries(VISIT_TYPE).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}</TextField>
            <TextField select label="Stomatolog" value={form.doctorId} disabled={user.role === 'doctor'} onChange={(e) => set({ doctorId: e.target.value })}>{state.users.filter((u) => u.role === 'doctor' && (u.active || u.id === form.doctorId)).map((d) => <MenuItem key={d.id} value={d.id}>{doctorName(d)}</MenuItem>)}</TextField>
            <TextField label="Asistent" value={form.assistant} onChange={(e) => set({ assistant: e.target.value })} />
            <TextField select label="Status tretmana" value={form.status} onChange={(e) => set({ status: e.target.value as Examination['status'] })}><MenuItem value="completed">Završeno</MenuItem><MenuItem value="inProgress">U toku, nastavlja se</MenuItem></TextField>
          </Box>
        </Section>

        <Section title="Tretirani zubi">
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Dodirnite jedan ili više zuba, pa izaberite površine i stanje posle zahvata.</Typography>
          <Odontogram chart={preview} selected={form.teeth.map((t) => t.tooth)} onToothClick={toggleTooth} defaultDentition={form.teeth[0] && isPrimary(form.teeth[0].tooth) ? 'primary' : 'permanent'} />
          <Box sx={{ display: 'grid', gap: 1.5, mt: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
            {form.teeth.map((w) => (
              <Stack key={w.tooth} direction="row" sx={{ gap: 2, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 2 }}>
                <Box sx={{ width: 104, flexShrink: 0 }}>
                  <SurfaceMap
                    tooth={w.tooth}
                    labels
                    disabled={['extracted', 'implant', 'crown'].includes(w.status)}
                    surfaces={Object.fromEntries(w.surfaces.map((s) => [s, w.status === 'caries' ? 'caries' : 'filling']))}
                    onSelect={(s) => updateTooth(w.tooth, { surfaces: w.surfaces.includes(s) ? w.surfaces.filter((x) => x !== s) : [...w.surfaces, s] })}
                  />
                </Box>
                <Stack sx={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Box><Typography variant="subtitle1">Zub {w.tooth}</Typography><Typography variant="caption" color="text.secondary">{toothName(w.tooth)}</Typography></Box>
                    <IconButton onClick={() => toggleTooth(w.tooth)} aria-label={`Ukloni zub ${w.tooth}`} sx={{ alignSelf: 'flex-start' }}><DeleteOutlined /></IconButton>
                  </Stack>
                  <TextField select size="small" label="Stanje posle zahvata" value={w.status} onChange={(e) => updateTooth(w.tooth, { status: e.target.value as ToothStatus, ...(['extracted', 'implant', 'crown', 'healthy'].includes(e.target.value) && { surfaces: [] }) })}>{TOOTH_STATUSES.map((s) => <MenuItem key={s} value={s}>{TOOTH_STATUS[s].label}</MenuItem>)}</TextField>
                  {w.surfaces.length > 0 && <Typography variant="caption">{w.surfaces.map((s) => surfaceName(s, w.tooth)).join(', ')}</Typography>}
                </Stack>
              </Stack>
            ))}
          </Box>
        </Section>

        <Section title="Nalaz i rad">
          <Stack sx={{ gap: 2 }}>
            <TextField id="pregled-dijagnoza" label="Dijagnoza" required value={form.diagnosis} onChange={(e) => set({ diagnosis: e.target.value })} error={submitted && !form.diagnosis.trim()} />
            <TextField label="Opis rada" multiline minRows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} />
            <Autocomplete multiple freeSolo options={MATERIALS} value={form.materials} onChange={(_, v) => set({ materials: v })} renderInput={(params) => <TextField {...params} label="Materijali" />} />
            <TextField label="Plan za sledeću posetu" value={form.plan} onChange={(e) => set({ plan: e.target.value })} />
          </Stack>
        </Section>

        <Section title="Snimci i fotografije">
          <Box
            component="label"
            onDragOver={(e: DragEvent) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e: DragEvent) => { e.preventDefault(); setDragging(false); void addFiles(e.dataTransfer.files); }}
            sx={{ position: 'relative', display: 'grid', placeItems: 'center', textAlign: 'center', p: 3, gap: 0.5, cursor: 'pointer', border: '2px dashed', borderColor: dragging ? 'primary.main' : 'divider', bgcolor: dragging ? '#DDF1EC' : 'background.default', borderRadius: 2.5, '&:focus-within': { borderColor: 'primary.main' } }}
          >
            <CloudUploadOutlined color="primary" />
            <Typography sx={{ fontWeight: 600 }}>Prevucite snimke ovde ili izaberite fajl</Typography>
            <Typography variant="caption" color="text.secondary">JPG, PNG ili WebP. Fajl ostaje samo u ovom pregledaču.</Typography>
            <input type="file" accept="image/*" multiple aria-label="Izaberite snimke" onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
          </Box>
          <Stack direction="row" sx={{ mt: 1, flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">Nemate snimak pri ruci? Dodajte ilustraciju:</Typography>
            {(Object.keys(ATTACHMENT_TYPE) as AttachmentType[]).map((type) => <Chip key={type} label={ATTACHMENT_TYPE[type]} onClick={() => set({ attachments: [...form.attachments, { id: uid('f'), type, title: ATTACHMENT_TYPE[type], tooth: type === 'RTG' || type === 'Photo' ? form.teeth[0]?.tooth : undefined, uploadedAt: today() }] })} />)}
          </Stack>
          <Stack sx={{ gap: 1.5, mt: 2 }}>
            {form.attachments.map((a) => (
              <Box key={a.id} sx={{ display: 'grid', gap: 1.5, alignItems: 'center', gridTemplateColumns: { xs: 'minmax(0, 1fr) 44px', sm: '120px minmax(0, 1fr) 170px 44px' } }}>
                <Box sx={{ aspectRatio: '2 / 1', borderRadius: 1.5, overflow: 'hidden', maxWidth: { xs: 160, sm: 'none' } }}><Xray image={a} chart={preview} /></Box>
                <TextField size="small" label="Naziv" value={a.title} onChange={(e) => updateAttachment(a.id, { title: e.target.value })} sx={{ order: { xs: 3, sm: 0 }, gridColumn: { xs: '1 / -1', sm: 'auto' } }} />
                <TextField select size="small" label="Vrsta" value={a.type} onChange={(e) => updateAttachment(a.id, { type: e.target.value as AttachmentType })} sx={{ order: { xs: 4, sm: 0 }, gridColumn: { xs: '1 / -1', sm: 'auto' } }}>{Object.entries(ATTACHMENT_TYPE).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}</TextField>
                <IconButton onClick={() => set({ attachments: form.attachments.filter((x) => x.id !== a.id) })} aria-label={`Ukloni ${a.title}`}><DeleteOutlined /></IconButton>
              </Box>
            ))}
          </Stack>
        </Section>

        <Section title="Terapija i preporuke">
          <Autocomplete key={form.therapies.length} freeSolo value={null} options={DRUGS.map((d) => d.name).filter((n) => !form.therapies.some((t) => t.medication === n))} onChange={(_, v) => v && addDrug(v)} blurOnSelect clearOnBlur renderInput={(params) => <TextField {...params} label="Dodaj lek" placeholder="Izaberite ili upišite naziv" />} />
          <Stack sx={{ gap: 1.5, mt: 1.5 }}>
            {form.therapies.map((t) => {
              const risk = checkDrug(t.medication, patient);
              return (
                <Box key={t.id} sx={{ p: 1.5, border: 1, borderColor: risk?.level === 'forbidden' ? 'error.main' : 'divider', borderRadius: 2 }}>
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="subtitle1">{t.medication}</Typography>
                    <IconButton onClick={() => set({ therapies: form.therapies.filter((x) => x.id !== t.id) })} aria-label={`Ukloni ${t.medication}`}><DeleteOutlined /></IconButton>
                  </Stack>
                  {risk && (
                    <Alert severity={risk.level === 'forbidden' ? 'error' : 'warning'} sx={{ mb: 1.5 }}>
                      {risk.level === 'forbidden' ? `Pacijent ima alergiju: ${risk.tags.join(', ')}.` : `Potreban oprez: ${risk.tags.join(', ')}.`}
                      {risk.level === 'forbidden' && <FormControlLabel sx={{ display: 'flex' }} control={<Checkbox size="small" checked={overrides.includes(t.id)} onChange={(e) => setOverrides(e.target.checked ? [...overrides, t.id] : overrides.filter((x) => x !== t.id))} />} label="Ipak propisujem na sopstvenu odgovornost" />}
                    </Alert>
                  )}
                  <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', md: '1.2fr 1fr .7fr 2.4fr' } }}>
                    <TextField size="small" label="Doza" value={t.dosage} onChange={(e) => updateTherapy(t.id, { dosage: e.target.value })} />
                    <TextField select size="small" label="Primena" value={t.everyHours} onChange={(e) => updateTherapy(t.id, { everyHours: Number(e.target.value) })}>{[0, 6, 8, 12, 24].map((h) => <MenuItem key={h} value={h}>{frequencyLabel({ everyHours: h })}</MenuItem>)}</TextField>
                    <TextField size="small" label="Broj dana" type="number" value={t.days} onChange={(e) => updateTherapy(t.id, { days: Math.max(1, Number(e.target.value)) })} sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }} />
                    <TextField size="small" label="Uputstvo" value={t.instructions} onChange={(e) => updateTherapy(t.id, { instructions: e.target.value })} sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }} />
                  </Box>
                </Box>
              );
            })}
          </Stack>
          <TextField label="Savet pacijentu posle zahvata" multiline minRows={2} fullWidth value={form.advice} onChange={(e) => set({ advice: e.target.value })} sx={{ mt: 2 }} />
        </Section>

        <Section title="Obračun">
          <Autocomplete key={form.items.reduce((n, i) => n + i.qty, 0)} value={null} options={services} groupBy={(s) => s.category} getOptionLabel={(s) => `${s.name}, ${money(s.price)}`} getOptionKey={(s) => s.id} onChange={(_, s) => s && set({ items: form.items.some((i) => i.serviceId === s.id) ? form.items.map((i) => (i.serviceId === s.id ? { ...i, qty: i.qty + 1 } : i)) : [...form.items, { serviceId: s.id, name: s.name, price: s.price, qty: 1 }] })} blurOnSelect clearOnBlur renderInput={(params) => <TextField {...params} label="Dodaj stavku iz cenovnika" />} />
          <Stack sx={{ mt: 1 }}>
            {form.items.map((i) => (
              <Stack key={i.serviceId} direction="row" sx={{ alignItems: 'center', gap: 1, py: 1, borderBottom: 1, borderColor: 'divider', flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
                <Typography sx={{ flex: { xs: '1 1 100%', sm: 1 } }}>{i.name}</Typography>
                <IconButton onClick={() => set({ items: i.qty > 1 ? form.items.map((x) => (x === i ? { ...i, qty: i.qty - 1 } : x)) : form.items.filter((x) => x !== i) })} aria-label={`Smanji količinu, ${i.name}`}><Remove /></IconButton>
                <Typography sx={{ width: 20, textAlign: 'center' }}>{i.qty}</Typography>
                <IconButton onClick={() => set({ items: form.items.map((x) => (x === i ? { ...i, qty: i.qty + 1 } : x)) })} aria-label={`Povećaj količinu, ${i.name}`}><Add /></IconButton>
                <Typography sx={{ width: 120, ml: 'auto', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{money(i.price * i.qty)}</Typography>
              </Stack>
            ))}
          </Stack>
          <Box sx={{ display: 'grid', gap: 2, mt: 2, alignItems: 'center', gridTemplateColumns: { xs: '1fr 1fr', md: '140px 200px 1fr auto' } }}>
            <TextField label="Popust (%)" type="number" value={form.discount} onChange={(e) => set({ discount: Math.min(100, Math.max(0, Number(e.target.value))) })} />
            <TextField label="Uplata sada (RSD)" type="number" value={payNow} disabled={!due} onChange={(e) => setPayNow(e.target.value)} />
            <ToggleButtonGroup exclusive size="small" value={method} onChange={(_, v) => v && setMethod(v)} aria-label="Način plaćanja" sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>
              {(['kartica', 'gotovina', 'prenos'] as const).map((m) => <ToggleButton key={m} value={m} sx={{ minHeight: 44, px: 2 }}>{m}</ToggleButton>)}
            </ToggleButtonGroup>
            <Button variant="outlined" disabled={!due} onClick={() => setPayNow(String(due))} sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>Plaćeno u celosti</Button>
          </Box>
          <Typography sx={{ mt: 2 }}>Ukupno {money(total)}, uplaćeno {money(paidBefore + payment)}, ostaje <b>{money(due - payment)}</b></Typography>
        </Section>
      </Stack>
    </ResponsiveDialog>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Typography variant="h6" component="h3" sx={{ mb: 1.5 }}>{title}</Typography>
      {children}
    </Box>
  );
}
