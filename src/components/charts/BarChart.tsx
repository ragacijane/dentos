import { useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { brand } from '@/theme';

interface Props {
  data: { label: string; values: number[] }[];
  series: string[];
  format: (n: number) => string;
  /** Kratak zapis za osu */
  axis?: (n: number) => string;
  height?: number;
}
const niceMax = (max: number) => {
  const power = 10 ** Math.floor(Math.log10(max || 1));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((m) => m >= max)!;
};

/** Složeni stubičasti grafikon. U Next.js može ostati ovakav ili ga zameniti @mui/x-charts. */
export function BarChart({ data, series, format, axis = format, height = 220 }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.values.reduce((s, v) => s + v, 0))));
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const shown = hover ?? data.length - 1;
  return (
    <Box>
      <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.5, mb: 2, alignItems: 'baseline' }} aria-live="polite">
        <Typography variant="body2" sx={{ fontWeight: 700 }}>{data[shown].label}</Typography>
        {series.map((name, i) => (
          <Stack key={name} direction="row" sx={{ gap: 0.75, alignItems: 'center' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: brand.chart[i] }} />
            <Typography variant="body2">{name} <b>{format(data[shown].values[i])}</b></Typography>
          </Stack>
        ))}
      </Stack>
      <Box sx={{ position: 'relative', height, ml: 5.5 }}>
        {ticks.map((t) => (
          <Box key={t} sx={{ position: 'absolute', insetInline: 0, top: `${(1 - t) * 100}%`, borderTop: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" sx={{ position: 'absolute', right: '100%', mr: 1, top: -10, whiteSpace: 'nowrap' }}>{axis(max * t)}</Typography>
          </Box>
        ))}
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex' }}>
          {data.map((d, index) => (
            <Box key={d.label} component="button" type="button" aria-label={`${d.label}: ${series.map((s, i) => `${s} ${format(d.values[i])}`).join(', ')}`} onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(index)} onBlur={() => setHover(null)} onClick={() => setHover(index)} sx={{ flex: 1, minWidth: 0, p: 0, border: 0, bgcolor: hover === index ? 'rgba(12,47,53,.05)' : 'transparent', display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', gap: '2px', cursor: 'default' }}>
              {d.values.map((v, i) => v > 0 && <Box key={series[i]} sx={{ width: '46%', maxWidth: 44, height: `${(v / max) * 100}%`, bgcolor: brand.chart[i], borderRadius: d.values.slice(i + 1).some((x) => x > 0) ? 0 : '4px 4px 0 0' }} />)}
            </Box>
          ))}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', ml: 5.5, mt: 0.75 }}>
        {data.map((d) => <Typography key={d.label} variant="caption" color="text.secondary" noWrap sx={{ flex: 1, minWidth: 0, textAlign: 'center' }}>{d.label}</Typography>)}
      </Box>
    </Box>
  );
}

/** Vodoravne trake sa vrednošću pored naziva. */
export function BarList({ rows, format }: { rows: { label: string; value: number; color?: string }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Stack sx={{ gap: 1.5 }}>
      {rows.map((r) => (
        <Box key={r.label}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
            <Typography variant="body2">{r.label}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{format(r.value)}</Typography>
          </Stack>
          <Box sx={{ height: 8, mt: 0.5, borderRadius: 1, bgcolor: 'background.default' }}><Box sx={{ width: `${(r.value / max) * 100}%`, height: 1, borderRadius: 1, bgcolor: r.color ?? brand.chart[0] }} /></Box>
        </Box>
      ))}
    </Stack>
  );
}
