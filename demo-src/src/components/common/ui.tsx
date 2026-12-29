/** Mali prezentacioni delovi koji se ponavljaju na svim ekranima. */
import type { ReactNode } from 'react';
import { Avatar, Box, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Paper, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import type { ChipProps, DialogProps, PaperProps } from '@mui/material';
import { Close } from '@mui/icons-material';
import { initials } from '@/lib/format';
import { brand } from '@/theme';

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ mb: { xs: 2, md: 3 }, gap: 1.5, justifyContent: 'space-between', alignItems: { sm: 'flex-end' } }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h4" component="h1">{title}</Typography>
        {subtitle && <Typography color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
      </Box>
      {actions && <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', flexShrink: 0 }}>{actions}</Stack>}
    </Stack>
  );
}

export function Panel({ title, action, children, sx, ...rest }: { title?: ReactNode; action?: ReactNode } & Omit<PaperProps, 'title'>) {
  return (
    <Paper variant="outlined" sx={[{ p: { xs: 2, md: 2.5 }, borderRadius: 3, minWidth: 0 }, ...(Array.isArray(sx) ? sx : [sx])]} {...rest}>
      {(title || action) && (
        <Stack direction="row" sx={{ mb: 2, gap: 1, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" component="h2">{title}</Typography>
          {action}
        </Stack>
      )}
      {children}
    </Paper>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <Stack sx={{ alignItems: 'center', textAlign: 'center', py: 4, px: 2, gap: 0.5 }}>
      <Box sx={{ width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: brand.mint, color: 'primary.main', mb: 1 }}>{icon}</Box>
      <Typography variant="subtitle1">{title}</Typography>
      {text && <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380 }}>{text}</Typography>}
      {action && <Box sx={{ mt: 1.5 }}>{action}</Box>}
    </Stack>
  );
}

export function PersonAvatar({ person, color, size = 40 }: { person: { firstName: string; lastName: string }; color?: string; size?: number }) {
  return (
    <Avatar aria-hidden sx={{ width: size, height: size, fontSize: size * 0.36, fontWeight: 700, bgcolor: color ?? brand.mint, color: color ? '#fff' : 'primary.dark' }}>
      {initials(person)}
    </Avatar>
  );
}

const SOFT = {
  success: { bgcolor: '#E2F3E8', color: '#125C33' },
  warning: { bgcolor: '#FCEBD5', color: '#7F4000' },
  error: { bgcolor: '#FBE7E8', color: '#9E1F2A' },
  info: { bgcolor: '#E4EDFA', color: '#1E4A8C' },
  primary: { bgcolor: brand.mint, color: '#075A50' },
  default: { bgcolor: '#E8EEEE', color: '#40555A' },
};
export type Tone = keyof typeof SOFT;
export function Tag({ tone = 'default', sx, ...props }: { tone?: Tone } & Omit<ChipProps, 'color'>) {
  return <Chip size="small" sx={[SOFT[tone], ...(Array.isArray(sx) ? sx : [sx])]} {...props} />;
}

/** Dijalog koji na telefonu zauzima ceo ekran. */
export function ResponsiveDialog({ title, children, actions, onClose, maxWidth = 'sm', ...rest }: { title: ReactNode; actions?: ReactNode; onClose: () => void } & Omit<DialogProps, 'title' | 'open' | 'onClose'>) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  return (
    <Dialog open fullWidth maxWidth={maxWidth} fullScreen={fullScreen} onClose={(_, reason) => reason !== 'backdropClick' && onClose()} {...rest}>
      <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1.5, pr: 1.5 }}>
        <Typography variant="h5" component="h2" sx={{ flex: 1, minWidth: 0 }}>{title}</Typography>
        <IconButton onClick={onClose} aria-label="Zatvori"><Close /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: { xs: 2, sm: 3 } }}>{children}</DialogContent>
      {actions && <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5, flexWrap: 'wrap', gap: 1 }}>{actions}</DialogActions>}
    </Dialog>
  );
}

/** Red "oznaka: vrednost" */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" component="dt">{label}</Typography>
      <Typography component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>{children || 'Nije uneto'}</Typography>
    </Box>
  );
}
