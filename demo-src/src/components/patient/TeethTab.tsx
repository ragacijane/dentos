import { useState } from 'react';
import { Alert, Box, Chip, Drawer, IconButton, Stack, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery, useTheme } from '@mui/material';
import { BoltOutlined, Close, TouchAppOutlined } from '@mui/icons-material';
import type { PatientRecord, Surface, ToothStatus } from '@/types';
import { EmptyState, Panel } from '@/components/common/ui';
import { Odontogram, OdontogramLegend } from '@/components/odontogram/Odontogram';
import { ToothPanel } from '@/components/patient/ToothPanel';
import { getTooth, TOOTH_STATUS, TOOTH_STATUSES } from '@/lib/dental';
import { age } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

/**
 * Odontogram sa dva načina rada:
 *  - detalji: dodir otvara panel zuba (bočno na desktopu, klizni modal na telefonu)
 *  - brzi unos: izabrano stanje se jednim dodirom upisuje na zub ili površinu
 */
export function TeethTab({ patient, editable }: { patient: PatientRecord; editable: boolean }) {
  const wide = useMediaQuery(useTheme().breakpoints.up('lg'));
  const { state, actions } = useSession();
  const { open } = useDialogs();
  const chart = state.teeth[patient.id];
  const firstOpen = state.exams.find((e) => e.patientId === patient.id && e.status === 'inProgress')?.teeth[0]?.tooth;
  const [tooth, setTooth] = useState<number | null>(wide ? firstOpen ?? null : null);
  const [quick, setQuick] = useState(false);
  const [brush, setBrush] = useState<ToothStatus>('caries');

  const paintTooth = (t: number) => {
    const same = getTooth(chart, t).status === brush;
    actions.saveTooth(patient.id, t, same || brush === 'healthy' ? { status: 'healthy', surfaces: {} } : { status: brush, ...(['extracted', 'implant', 'crown'].includes(brush) && { surfaces: {} }) });
  };
  const paintSurface = (t: number, s: Surface) => {
    const current = getTooth(chart, t);
    const mark = brush === 'caries' || brush === 'filling' ? brush : undefined;
    const surfaces = { ...current.surfaces };
    if (!mark || surfaces[s] === mark) delete surfaces[s];
    else surfaces[s] = mark;
    const left = Object.values(surfaces);
    const status = left.includes('caries') ? 'caries' : left.includes('filling') ? 'filling' : 'healthy';
    actions.saveTooth(patient.id, t, { surfaces, ...(current.status !== 'treated' && { status }) });
  };

  const panel = tooth && <ToothPanel key={tooth} patientId={patient.id} tooth={tooth} editable={editable} />;
  return (
    <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 340px' } }}>
      <Panel
        title="Odontogram"
        action={
          editable && (
            <ToggleButtonGroup size="small" exclusive value={quick} onChange={(_, v) => v !== null && setQuick(v)} aria-label="Način rada">
              <ToggleButton value={false} sx={{ minHeight: 40, gap: 0.75, px: 1.5 }}><TouchAppOutlined fontSize="small" />Detalji</ToggleButton>
              <ToggleButton value sx={{ minHeight: 40, gap: 0.75, px: 1.5 }}><BoltOutlined fontSize="small" />Brzi unos</ToggleButton>
            </ToggleButtonGroup>
          )
        }
      >
        {quick && (
          <Stack sx={{ gap: 1, mb: 2, p: 1.5, bgcolor: 'background.default', borderRadius: 2 }}>
            <Typography variant="body2">Izaberite stanje, pa dodirnite zub ili njegovu površinu. Drugi dodir poništava unos.</Typography>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
              {TOOTH_STATUSES.map((s) => <Chip key={s} label={TOOTH_STATUS[s].label} onClick={() => setBrush(s)} aria-pressed={brush === s} sx={{ height: 40, bgcolor: brush === s ? TOOTH_STATUS[s].color : '#fff', color: brush === s ? '#fff' : TOOTH_STATUS[s].color, border: 1, borderColor: TOOTH_STATUS[s].color, '&:hover, &.Mui-focusVisible': { bgcolor: brush === s ? TOOTH_STATUS[s].color : TOOTH_STATUS[s].soft } }} />)}
            </Stack>
          </Stack>
        )}
        <Odontogram
          chart={chart}
          defaultDentition={age(patient.birthDate) < 10 ? 'primary' : 'permanent'}
          selected={quick || !tooth ? [] : [tooth]}
          onToothClick={quick ? paintTooth : setTooth}
          onToothDoubleClick={editable && !quick ? (t) => open({ type: 'exam', patientId: patient.id, tooth: t }) : undefined}
          onSurfaceClick={quick ? paintSurface : undefined}
        />
        <Box sx={{ mt: 2 }}><OdontogramLegend /></Box>
        {editable && !quick && wide && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>Dvostruki klik na zub otvara novi pregled.</Typography>}
        {!editable && <Alert severity="info" icon={false} sx={{ mt: 2 }}>Dodirnite zub da vidite njegovu istoriju. Podatke unosi vaš stomatolog.</Alert>}
      </Panel>
      {wide ? (
        <Panel>{panel || <EmptyState icon={<TouchAppOutlined />} title="Izaberite zub" text="Ovde se pojavljuju stanje, istorija i snimci zuba." />}</Panel>
      ) : (
        <Drawer anchor="bottom" open={!!tooth && !quick} onClose={() => setTooth(null)} slotProps={{ paper: { sx: { maxHeight: '88dvh', borderRadius: '18px 18px 0 0', p: 2, pb: 4 } } }}>
          <IconButton onClick={() => setTooth(null)} aria-label="Zatvori" sx={{ position: 'absolute', right: 10, top: 10, zIndex: 1 }}><Close /></IconButton>
          <Box sx={{ width: '100%', maxWidth: 620, mx: 'auto' }}>{panel}</Box>
        </Drawer>
      )}
    </Box>
  );
}
