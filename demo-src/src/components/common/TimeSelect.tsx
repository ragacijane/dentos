import { MenuItem, TextField } from '@mui/material';
import type { TextFieldProps } from '@mui/material';
import { fromMinutes } from '@/lib/format';

type Props = Omit<TextFieldProps, 'onChange' | 'value' | 'select'> & { value: string; onChange: (time: string) => void; step?: number };

/** Izbor vremena u 24-časovnom formatu, bez obzira na jezik pregledača. */
export function TimeSelect({ value, onChange, step = 30, ...rest }: Props) {
  const times = Array.from({ length: (16 * 60) / step + 1 }, (_, i) => fromMinutes(360 + i * step));
  const options = times.includes(value) ? times : [...times, value].sort();
  return (
    <TextField select value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
    </TextField>
  );
}
