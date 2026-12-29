import { useState } from 'react';
import { Box, ButtonBase, Stack, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery, useTheme } from '@mui/material';
import type { Surface, TeethChart } from '@/types';
import { getTooth, QUADRANTS, TOOTH_STATUS, TOOTH_STATUSES, toothName } from '@/lib/dental';
import type { Arch, Dentition } from '@/lib/dental';
import { shapeOf, SurfaceMap, ToothDrawing } from '@/components/odontogram/Tooth';
import { brand } from '@/theme';

interface Props {
  chart: TeethChart | undefined;
  selected?: number[];
  onToothClick: (tooth: number) => void;
  onToothDoubleClick?: (tooth: number) => void;
  /** Kada postoji, površine se označavaju direktno na šemi. */
  onSurfaceClick?: (tooth: number, surface: Surface) => void;
  defaultDentition?: Dentition;
}

/**
 * Interaktivna FDI šema.
 * Široki ekran: ceo zubni luk u jednom redu. Telefon: jedna vilica, po kvadrant u redu,
 * da svaki zub ostane dovoljno velik za prst.
 */
export function Odontogram({ chart, selected = [], onToothClick, onToothDoubleClick, onSurfaceClick, defaultDentition = 'permanent' }: Props) {
  const compact = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [dentition, setDentition] = useState<Dentition>(defaultDentition);
  const [arch, setArch] = useState<Arch>('upper');
  const quadrants = QUADRANTS[dentition];

  const renderTeeth = (teeth: number[], which: Arch) => (
    <Box sx={{ display: 'flex', flex: 1, justifyContent: 'center', gap: { xs: '3px', md: '2px' } }}>
      {teeth.map((tooth) => {
        const state = getTooth(chart, tooth);
        const active = selected.includes(tooth);
        const number = (
          <Typography variant="caption" sx={{ fontWeight: active ? 800 : 600, lineHeight: '24px', fontVariantNumeric: 'tabular-nums', color: active ? 'primary.dark' : 'text.secondary' }}>
            {tooth}
          </Typography>
        );
        const surfaces = (
          <Box sx={{ width: '100%', maxWidth: 30, mx: 'auto', px: '1px', [which === 'upper' ? 'mt' : 'mb']: 'auto' }}>
            <SurfaceMap tooth={tooth} surfaces={state.surfaces} disabled={['extracted', 'implant', 'crown'].includes(state.status)} onSelect={onSurfaceClick && ((s) => onSurfaceClick(tooth, s))} />
          </Box>
        );
        return (
          <Box key={tooth} sx={{ flex: `${shapeOf(tooth).width} 1 0`, minWidth: 0, maxWidth: shapeOf(tooth).width * 1.3, display: 'flex', flexDirection: 'column', borderRadius: 1.5, bgcolor: active ? brand.mint : 'transparent', boxShadow: active ? 'inset 0 0 0 2px #0A7568' : 'none', py: 0.5 }}>
            {which === 'lower' && surfaces}
            <ButtonBase
              onClick={() => onToothClick(tooth)}
              onDoubleClick={() => onToothDoubleClick?.(tooth)}
              aria-label={`Zub ${tooth}, ${toothName(tooth)}, ${TOOTH_STATUS[state.status].label}`}
              aria-pressed={active}
              sx={{ display: 'flex', flexDirection: which === 'upper' ? 'column' : 'column-reverse', width: '100%', borderRadius: 1.5, touchAction: 'manipulation', '&:hover': { bgcolor: 'action.hover' }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}
            >
              {number}
              <Box sx={{ width: '100%', px: '1px' }}><ToothDrawing tooth={tooth} state={state} /></Box>
            </ButtonBase>
            {which === 'upper' && surfaces}
          </Box>
        );
      })}
    </Box>
  );

  return (
    <Box>
      <Stack direction="row" sx={{ mb: 1.5, gap: 1, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <ToggleButtonGroup size="small" exclusive value={dentition} onChange={(_, v) => v && setDentition(v)} aria-label="Denticija">
          <ToggleButton value="permanent" sx={{ px: 1.75, minHeight: 40 }}>Stalni</ToggleButton>
          <ToggleButton value="primary" sx={{ px: 1.75, minHeight: 40 }}>Mlečni</ToggleButton>
        </ToggleButtonGroup>
        {compact && (
          <ToggleButtonGroup size="small" exclusive value={arch} onChange={(_, v) => v && setArch(v)} aria-label="Vilica">
            <ToggleButton value="upper" sx={{ px: 1.75, minHeight: 40 }}>Gornja</ToggleButton>
            <ToggleButton value="lower" sx={{ px: 1.75, minHeight: 40 }}>Donja</ToggleButton>
          </ToggleButtonGroup>
        )}
      </Stack>

      {compact ? (
        <Stack sx={{ gap: 1.5 }}>
          {quadrants[arch].map((teeth, i) => (
            <Box key={teeth[0]}>
              <Typography variant="caption" color="text.secondary">{i === 0 ? 'Desna strana pacijenta' : 'Leva strana pacijenta'}</Typography>
              {renderTeeth(teeth, arch)}
            </Box>
          ))}
        </Stack>
      ) : (
        <Box>
          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography variant="caption" color="text.secondary">Desna strana pacijenta</Typography>
            <Typography variant="caption" color="text.secondary">Leva strana pacijenta</Typography>
          </Stack>
          {(['upper', 'lower'] as const).map((which) => (
            <Box key={which} sx={{ display: 'flex', gap: { sm: '8px', lg: '14px' }, py: 1, '& + &': { borderTop: `1px solid ${brand.line}` } }}>
              {renderTeeth(quadrants[which][0], which)}
              <Box sx={{ width: '1px', bgcolor: 'divider' }} />
              {renderTeeth(quadrants[which][1], which)}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

/** Legenda koristi isti crtež kao i šema, pa se simboli prepoznaju i bez boje. */
export function OdontogramLegend() {
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 1 }}>
      {TOOTH_STATUSES.map((status) => (
        <Stack key={status} direction="row" sx={{ gap: 0.75, alignItems: 'center' }}>
          <Box sx={{ width: 11 }}><ToothDrawing tooth={14} state={{ status, surfaces: {}, updatedAt: '' }} /></Box>
          <Typography variant="caption" color="text.secondary">{TOOTH_STATUS[status].label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}
