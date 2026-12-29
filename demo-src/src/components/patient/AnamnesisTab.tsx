import { useState } from 'react';
import { Box, Button, Checkbox, Chip, FormControlLabel, IconButton, Stack, TextField, Typography } from '@mui/material';
import { DeleteOutlined, StickyNote2Outlined } from '@mui/icons-material';
import type { PatientRecord } from '@/types';
import { EmptyState, Panel, Tag } from '@/components/common/ui';
import { doctorName } from '@/lib/access';
import { ALLERGIES, CONDITIONS, MEDICATIONS } from '@/lib/dental';
import { fullName, now, shortDate, time, uid } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

type Field = 'allergies' | 'conditions' | 'medications';
const GROUPS: { field: Field; title: string; add: string; options: string[] }[] = [
  { field: 'allergies', title: 'Alergije', add: 'Druga alergija', options: ALLERGIES },
  { field: 'conditions', title: 'Bolesti i stanja', add: 'Druga bolest ili stanje', options: CONDITIONS },
  { field: 'medications', title: 'Terapija koju pacijent već uzima', add: 'Drugi lek ili terapija', options: MEDICATIONS },
];

/** Alergije, bolesti, stalna terapija i interne napomene ordinacije. Pacijent napomene ne vidi. */
export function AnamnesisTab({ patient, editable }: { patient: PatientRecord; editable: boolean }) {
  return (
    <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: editable ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 900px)' } }}>
      <Panel title="Medicinska anamneza">
        <Stack sx={{ gap: 3 }}>
          {GROUPS.map((g) => <TagGroup key={g.field} patient={patient} editable={editable} {...g} />)}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {editable ? 'Izmene se čuvaju odmah i pojavljuju u upozorenju na vrhu kartona.' : 'Ove podatke menja ordinacija. Ako nešto nije tačno, recite doktoru.'}
        </Typography>
      </Panel>
      {editable && <Notes patient={patient} />}
    </Box>
  );
}

function TagGroup({ patient, editable, field, title, add, options }: { patient: PatientRecord; editable: boolean } & (typeof GROUPS)[number]) {
  const { actions } = useSession();
  const [text, setText] = useState('');
  const values = patient[field];
  const save = (next: string[]) => actions.savePatient({ ...patient, [field]: next });
  const toggle = (value: string) => save(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
  const addCustom = () => {
    const value = text.trim();
    const known = [...options, ...values].find((v) => v.toLowerCase() === value.toLowerCase()) ?? value;
    if (value && !values.includes(known)) save([...values, known]);
    setText('');
  };
  const chips = editable ? [...options, ...values.filter((v) => !options.includes(v))] : values;

  return (
    <Box>
      <Typography variant="subtitle1" component="h3" sx={{ mb: 1 }}>{title}</Typography>
      {chips.length === 0 && <Typography color="text.secondary">Nema evidentiranih.</Typography>}
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {chips.map((v) => {
          const active = values.includes(v);
          return editable ? (
            <Chip key={v} label={v} aria-pressed={active} color={active ? 'error' : 'default'} onClick={() => toggle(v)} onDelete={active ? () => toggle(v) : undefined} sx={{ height: 40, maxWidth: '100%' }} />
          ) : (
            <Tag key={v} tone="error" label={v} />
          );
        })}
      </Stack>
      {editable && (
        <Stack component="form" direction="row" onSubmit={(e) => { e.preventDefault(); addCustom(); }} sx={{ gap: 1, mt: 1.5 }}>
          <TextField id={`anamneza-${field}`} size="small" fullWidth label={add} value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" variant="outlined" disabled={!text.trim()}>Dodaj</Button>
        </Stack>
      )}
    </Box>
  );
}

function Notes({ patient }: { patient: PatientRecord }) {
  const { user, actions, findUser } = useSession();
  const { toast } = useDialogs();
  const [text, setText] = useState('');
  const [important, setImportant] = useState(false);
  const notes = patient.notes ?? [];
  const add = () => {
    actions.savePatient({ ...patient, notes: [{ id: uid('b'), text: text.trim(), important, authorId: user.id, createdAt: now() }, ...notes] });
    setText('');
    setImportant(false);
    toast('Napomena je sačuvana.');
  };
  const author = (id: string) => {
    const u = findUser(id);
    return u?.role === 'doctor' ? doctorName(u) : fullName(u);
  };
  return (
    <Panel title="Napomene o pacijentu">
      <TextField id="napomena-tekst" label="Nova napomena" placeholder="Na primer: plaši se igle, odgovaraju mu jutarnji termini" multiline minRows={3} fullWidth value={text} onChange={(e) => setText(e.target.value)} helperText="Vide je samo vlasnik i dodeljeni doktori, pacijent je ne vidi" />
      <Stack direction="row" sx={{ mt: 1, gap: 1, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <FormControlLabel control={<Checkbox checked={important} onChange={(e) => setImportant(e.target.checked)} />} label="Važno, prikaži na vrhu kartona" />
        <Button variant="contained" disabled={!text.trim()} onClick={add}>Dodaj napomenu</Button>
      </Stack>
      {notes.length === 0 && <EmptyState icon={<StickyNote2Outlined />} title="Još nema napomena" />}
      <Stack sx={{ mt: 1 }}>
        {notes.map((n) => (
          <Stack key={n.id} direction="row" sx={{ gap: 1, py: 1.5, borderTop: 1, borderColor: 'divider', alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {n.important && <Tag tone="warning" label="Važno" sx={{ mb: 0.5 }} />}
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{n.text}</Typography>
              <Typography variant="caption" color="text.secondary">{author(n.authorId)}, {shortDate(n.createdAt)} u {time(n.createdAt)}</Typography>
            </Box>
            <IconButton aria-label={`Obriši napomenu: ${n.text.slice(0, 40)}`} onClick={() => { actions.savePatient({ ...patient, notes: notes.filter((x) => x.id !== n.id) }); toast('Napomena je obrisana.', 'info'); }}><DeleteOutlined /></IconButton>
          </Stack>
        ))}
      </Stack>
    </Panel>
  );
}
