import { useState } from 'react';
import { Box, Button, Chip, Divider, Stack, TextField, Typography } from '@mui/material';
import { Add } from '@mui/icons-material';
import type { Surface } from '@/types';
import { Tag } from '@/components/common/ui';
import { SurfaceMap, ToothDrawing } from '@/components/odontogram/Tooth';
import { Xray } from '@/components/imaging/Xray';
import { getTooth, surfaceName, TOOTH_STATUS, TOOTH_STATUSES, toothName } from '@/lib/dental';
import { shortDate } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

const NEXT = { none: 'caries', caries: 'filling', filling: undefined } as const;

/** Detalji jednog zuba: stanje, površine, beleška, istorija i snimci. */
export function ToothPanel({ patientId, tooth, editable }: { patientId: string; tooth: number; editable: boolean }) {
  const { state, actions } = useSession();
  const { open } = useDialogs();
  const current = getTooth(state.teeth[patientId], tooth);
  const [notes, setNotes] = useState(current.notes ?? '');
  const exams = state.exams.filter((e) => e.patientId === patientId);
  const history = exams.filter((e) => e.teeth.some((w) => w.tooth === tooth));
  const images = exams.flatMap((e) => e.attachments).filter((i) => i.tooth === tooth);
  const status = TOOTH_STATUS[current.status];
  const marked = Object.entries(current.surfaces).filter(([, v]) => v) as [Surface, 'caries' | 'filling'][];
  const noSurfaces = ['extracted', 'implant', 'crown'].includes(current.status);

  const cycle = (s: Surface) => {
    const surfaces = { ...current.surfaces, [s]: NEXT[current.surfaces[s] ?? 'none'] };
    if (!surfaces[s]) delete surfaces[s];
    actions.saveTooth(patientId, tooth, { surfaces });
  };

  return (
    <Stack sx={{ gap: 2 }}>
      <Stack direction="row" sx={{ gap: 2, alignItems: 'center' }}>
        <Box sx={{ width: 40, flexShrink: 0 }}><ToothDrawing tooth={tooth} state={current} /></Box>
        <Box>
          <Typography variant="h5" component="h2">Zub {tooth}</Typography>
          <Typography variant="body2" color="text.secondary">{toothName(tooth)}</Typography>
          <Chip size="small" label={status.label} sx={{ mt: 0.75, bgcolor: status.soft, color: status.color }} />
        </Box>
      </Stack>

      {editable && (
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Stanje zuba</Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {TOOTH_STATUSES.map((s) => {
              const active = s === current.status;
              return <Chip key={s} label={TOOTH_STATUS[s].label} aria-pressed={active} onClick={() => actions.saveTooth(patientId, tooth, { status: s, ...(['healthy', 'extracted', 'implant', 'crown'].includes(s) && { surfaces: {} }) })} sx={{ height: 38, bgcolor: active ? TOOTH_STATUS[s].color : TOOTH_STATUS[s].soft, color: active ? '#fff' : TOOTH_STATUS[s].color, '&:hover, &.Mui-focusVisible': { bgcolor: TOOTH_STATUS[s].color, color: '#fff' } }} />;
            })}
          </Stack>
        </Box>
      )}

      {!noSurfaces && (editable || marked.length > 0) && (
        <Stack direction="row" sx={{ gap: 2, alignItems: 'center' }}>
          <Box sx={{ width: 132, flexShrink: 0 }}><SurfaceMap tooth={tooth} surfaces={current.surfaces} labels onSelect={editable ? cycle : undefined} /></Box>
          <Box>
            <Typography variant="subtitle2">Površine</Typography>
            {marked.map(([s, v]) => <Typography key={s} variant="body2">{surfaceName(s, tooth)}: {TOOTH_STATUS[v].label.toLowerCase()}</Typography>)}
            {editable && <Typography variant="caption" color="text.secondary">Dodir menja: karijes, ispun, zdravo.</Typography>}
          </Box>
        </Stack>
      )}

      {editable ? (
        <TextField label="Beleška za zub" multiline minRows={2} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (current.notes ?? '') && actions.saveTooth(patientId, tooth, { notes })} helperText="Čuva se automatski" />
      ) : (
        current.notes && <Typography>{current.notes}</Typography>
      )}

      {editable && <Button variant="contained" size="large" startIcon={<Add />} onClick={() => open({ type: 'exam', patientId, tooth })}>Novi pregled za zub {tooth}</Button>}

      <Divider />
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Istorija zuba</Typography>
        {history.length === 0 && <Typography variant="body2" color="text.secondary">Nema zabeleženih intervencija.</Typography>}
        <Stack sx={{ gap: 1.5 }}>
          {history.map((e) => (
            <Box key={e.id}>
              <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{e.title}</Typography>
                {e.status === 'inProgress' && <Tag tone="info" label="U toku" />}
              </Stack>
              <Typography variant="caption" color="text.secondary">{shortDate(e.date)} {e.diagnosis}</Typography>
            </Box>
          ))}
        </Stack>
      </Box>
      {images.length > 0 && (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
          {images.map((image, index) => (
            <Box key={image.id} component="button" type="button" onClick={() => open({ type: 'images', patientId, images, index })} aria-label={`Otvori ${image.title}`} sx={{ p: 0, border: 0, borderRadius: 2, overflow: 'hidden', aspectRatio: '2 / 1', cursor: 'pointer', bgcolor: '#0A0D0E' }}>
              <Xray image={image} chart={state.teeth[patientId]} />
            </Box>
          ))}
        </Box>
      )}
    </Stack>
  );
}
