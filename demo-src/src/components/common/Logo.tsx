import { Stack, Typography } from '@mui/material';

export function ToothMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M9 3.5C4.5 3.5 3 8 4 12.5c.8 3.5 2 5 2.5 9 .5 4 1.2 7 3.3 7 2.7 0 2.2-8.5 6.2-8.5s3.5 8.5 6.2 8.5c2.1 0 2.8-3 3.3-7 .5-4 1.7-5.5 2.5-9C29 8 27.5 3.5 23 3.5c-3 0-4.5 1.7-7 1.7S12 3.5 9 3.5Z" fill="#7FD9C8" />
      <path d="M10 8.5c-1.8.3-2.300 2.2-1.8 4.300" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
export function Logo({ color = '#fff' }: { color?: string }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, color }}>
      <ToothMark />
      <Typography component="span" sx={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.02em' }}>DentOS</Typography>
    </Stack>
  );
}
