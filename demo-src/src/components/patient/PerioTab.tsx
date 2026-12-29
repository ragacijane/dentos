import { useState } from 'react';
import { Box, Button, ButtonBase, Stack, Switch, FormControlLabel, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { BackspaceOutlined, SkipNext } from '@mui/icons-material';
import type { PerioTooth } from '@/types';
import { Panel } from '@/components/common/ui';
import { getTooth, QUADRANTS, toothName } from '@/lib/dental';
import type { Arch } from '@/lib/dental';
import { useSession } from '@/store/DemoStore';

const SITES = ['MV', 'V', 'DV', 'ML', 'L', 'DL'];
const EMPTY: PerioTooth = { depth: [null, null, null, null, null, null], bleeding: [false, false, false, false, false, false] };
/** Do 3 mm je uredno, 4 i 5 traži praćenje, od 6 je duboki džep. */
const tone = (depth: number | null) => (depth === null ? { bgcolor: '#fff', color: '#53686C' } : depth <= 3 ? { bgcolor: '#E2F3E8', color: '#125C33' } : depth <= 5 ? { bgcolor: '#FCE0BD', color: '#6E3700' } : { bgcolor: '#C62F3B', color: '#fff' });

/** Parodontalni status sa numeričkom tastaturom: posle cifre unos sam prelazi na sledeće mesto. */
export function PerioTab({ patientId, editable }: { patientId: string; editable: boolean }) {
  const { state, actions } = useSession();
  const [arch, setArch] = useState<Arch>('upper');
  const teeth = QUADRANTS.permanent[arch].flat().filter((t) => getTooth(state.teeth[patientId], t).status !== 'extracted');
  const [cell, setCell] = useState({ tooth: teeth[0], site: 0 });
  const read = (t: number) => state.perio[patientId]?.[t] ?? EMPTY;

  const move = (step: 1 | -1) => {
    const at = teeth.indexOf(cell.tooth) * 6 + cell.site + step;
    if (at < 0 || at >= teeth.length * 6) return;
    const tooth = teeth[Math.floor(at / 6)];
    setCell({ tooth, site: at % 6 });
    if (tooth !== cell.tooth) document.getElementById(`perio-${tooth}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const write = (depth: number | null) => {
    const value = read(cell.tooth);
    actions.savePerio(patientId, cell.tooth, { ...value, depth: value.depth.map((d, i) => (i === cell.site ? depth : d)) });
  };
  const enter = (depth: number) => {
    write(depth);
    move(1);
  };
  const toggleBleeding = () => {
    const value = read(cell.tooth);
    actions.savePerio(patientId, cell.tooth, { ...value, bleeding: value.bleeding.map((b, i) => (i === cell.site ? !b : b)) });
  };

  const measured = Object.values(state.perio[patientId] ?? {}).flatMap((t) => t.depth.map((d, i) => ({ d, b: t.bleeding[i] }))).filter((x) => x.d !== null);
  const deep = measured.filter((x) => x.d! >= 4).length;
  const bleeding = measured.length ? Math.round((measured.filter((x) => x.b).length / measured.length) * 100) : 0;

  return (
    <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: editable ? 'minmax(0, 1fr) 280px' : 'minmax(0, 1fr)' } }}>
      <Panel
        title="Dubina džepova (mm)"
        action={
          <ToggleButtonGroup size="small" exclusive value={arch} onChange={(_, v) => { if (v) { setArch(v); setCell({ tooth: QUADRANTS.permanent[v as Arch].flat().find((t) => getTooth(state.teeth[patientId], t).status !== 'extracted')!, site: 0 }); } }} aria-label="Vilica">
            <ToggleButton value="upper" sx={{ minHeight: 40 }}>Gornja</ToggleButton>
            <ToggleButton value="lower" sx={{ minHeight: 40 }}>Donja</ToggleButton>
          </ToggleButtonGroup>
        }
      >
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {measured.length ? `Izmereno mesta: ${measured.length}. Džepova od 4 mm i dubljih: ${deep}. Krvarenje na sondiranje: ${bleeding}%.` : 'Još nema merenja.'}
        </Typography>
        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(150px, 1fr))' } }}>
          {teeth.map((t) => {
            const value = read(t);
            return (
              <Box key={t} id={`perio-${t}`} sx={{ p: 1, borderRadius: 2, bgcolor: 'background.default' }}>
                <Typography variant="subtitle2">Zub {t}</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.5, mt: 0.5 }}>
                  {SITES.map((site, i) => {
                    const active = editable && cell.tooth === t && cell.site === i;
                    return (
                      <ButtonBase key={site} disabled={!editable} onClick={() => setCell({ tooth: t, site: i })} aria-label={`Zub ${t}, ${site}: ${value.depth[i] ?? 'bez merenja'}${value.bleeding[i] ? ', krvari' : ''}`} sx={{ position: 'relative', height: 44, borderRadius: 1.25, fontSize: 16, fontWeight: 700, border: 1, borderColor: 'divider', ...tone(value.depth[i]), outline: active ? '3px solid #0A7568' : 'none', outlineOffset: -1 }}>
                        {value.depth[i] ?? <Box component="span" sx={{ fontSize: 13, fontWeight: 500 }}>{site}</Box>}
                        {value.bleeding[i] && <Box sx={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: '50%', bgcolor: '#C62F3B', border: '1px solid #fff' }} />}
                      </ButtonBase>
                    );
                  })}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Panel>
      {editable && (
        <Panel sx={{ position: 'sticky', bottom: { xs: 72, md: 'auto' }, top: { md: 124 }, zIndex: 2, boxShadow: { xs: 6, md: 0 } }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Typography variant="h6">Zub {cell.tooth}, {SITES[cell.site]}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>{toothName(cell.tooth)}</Typography>
          </Stack>
          <FormControlLabel control={<Switch checked={read(cell.tooth).bleeding[cell.site]} onChange={toggleBleeding} color="error" />} label="Krvarenje" />
          <Box sx={{ display: 'grid', gap: 0.75, gridTemplateColumns: { xs: 'repeat(6, 1fr)', md: 'repeat(3, 1fr)' } }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <Button key={n} variant="outlined" onClick={() => enter(n)} sx={{ minWidth: 0, minHeight: { xs: 46, md: 56 }, fontSize: 20 }}>{n}</Button>)}
            <Button variant="outlined" onClick={() => { write(null); move(-1); }} aria-label="Obriši i vrati se" sx={{ minWidth: 0 }}><BackspaceOutlined /></Button>
            <Button variant="outlined" onClick={() => enter(10)} sx={{ minWidth: 0, minHeight: 46, fontSize: 18 }}>10</Button>
            <Button variant="outlined" onClick={() => move(1)} aria-label="Preskoči" sx={{ minWidth: 0 }}><SkipNext /></Button>
          </Box>
        </Panel>
      )}
    </Box>
  );
}
