import { useState } from 'react';
import { Box, ButtonBase, Collapse, Button, Stack, Typography } from '@mui/material';
import { ArrowForward, ExpandMore } from '@mui/icons-material';
import type { Role } from '@/types';
import { Logo } from '@/components/common/Logo';
import { PersonAvatar } from '@/components/common/ui';
import { DEMO_ACCOUNT } from '@/components/layout/DemoBar';
import { ToothDrawing } from '@/components/odontogram/Tooth';
import { doctorName, ROLE_LABEL } from '@/lib/access';
import { getTooth } from '@/lib/dental';
import { fullName } from '@/lib/format';
import { useStore } from '@/store/DemoStore';
import { brand } from '@/theme';

const DESCRIPTION: Record<Role, string> = {
  admin: 'Poslovanje, svi kartoni, cenovnik, doktori i radno vreme',
  doctor: 'Raspored, odontogram, unos pregleda, snimci i terapije',
  patient: 'Moj karton, snimci, podsetnik za lekove i zakazivanje',
};
const ARCH = [14, 13, 12, 11, 21, 22, 23, 24];

export function LoginView() {
  const { state, signIn } = useStore();
  const [showAll, setShowAll] = useState(false);
  const mainIds = Object.values(DEMO_ACCOUNT);
  const others = state.users.filter((u) => u.active && !mainIds.includes(u.id));

  return (
    <Box sx={{ minHeight: '100dvh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' }, gridTemplateRows: { xs: 'auto 1fr', md: '1fr' } }}>
      <Box sx={{ bgcolor: brand.deep, color: '#fff', p: { xs: 2.5, md: 6 }, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
        <Logo />
        <Box sx={{ my: { xs: 3, md: 'auto' }, maxWidth: 520 }}>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '3rem' } }}>Digitalni karton za savremenu ordinaciju</Typography>
          <Typography sx={{ mt: 1.5, color: '#B9D2D1', fontSize: { md: '1.125rem' } }}>Demo aplikacija. Izaberite ulogu i isprobajte je, izmene ostaju samo u ovom pregledaču.</Typography>
        </Box>
        <Box aria-hidden sx={{ display: { xs: 'none', md: 'flex' }, gap: 1, mx: -6, mb: -8, px: 3 }}>
          {ARCH.map((t) => <Box key={t} sx={{ flex: 1 }}><ToothDrawing tooth={t} state={t === 11 ? { status: 'crown', surfaces: {}, updatedAt: '' } : t === 23 ? { status: 'implant', surfaces: {}, updatedAt: '' } : getTooth(undefined, t)} /></Box>)}
        </Box>
      </Box>

      <Stack component="main" sx={{ p: { xs: 2, md: 6 }, bgcolor: 'background.paper', justifyContent: 'center' }}>
        <Box sx={{ width: '100%', maxWidth: 480, mx: 'auto' }}>
          <Typography variant="h4" component="h2" sx={{ mb: 2 }}>Uđite kao</Typography>
          <Stack sx={{ gap: 1.5 }}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((role) => {
              const account = state.users.find((u) => u.id === DEMO_ACCOUNT[role]);
              return account?.active ? (
                <ButtonBase key={role} onClick={() => signIn(account.id)} sx={{ p: 2, gap: 2, borderRadius: 3, border: 1, borderColor: 'divider', textAlign: 'left', '&:hover': { borderColor: 'primary.main', bgcolor: '#F4FAF8' }, '&.Mui-focusVisible': { outline: '3px solid', outlineColor: 'primary.main' } }}>
                  <PersonAvatar person={account} color={account.color ?? brand.deep} size={48} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="h6" component="span">{ROLE_LABEL[role]}</Typography>
                    <Typography variant="body2" color="text.secondary">{DESCRIPTION[role]}</Typography>
                  </Box>
                  <ArrowForward color="primary" />
                </ButtonBase>
              ) : null;
            })}
          </Stack>
          <Button onClick={() => setShowAll(!showAll)} aria-expanded={showAll} endIcon={<ExpandMore sx={{ transform: showAll ? 'rotate(180deg)' : 'none' }} />} sx={{ mt: 2 }}>Ostali demo nalozi</Button>
          <Collapse in={showAll}>
            <Stack sx={{ gap: 0.5, mt: 1 }}>
              {others.map((u) => (
                <ButtonBase key={u.id} onClick={() => signIn(u.id)} sx={{ justifyContent: 'flex-start', gap: 1.5, p: 1, borderRadius: 2, textAlign: 'left', '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' } }}>
                  <PersonAvatar person={u} color={u.color} size={34} />
                  <Box><Typography variant="subtitle2">{u.role === 'doctor' ? doctorName(u) : fullName(u)}</Typography><Typography variant="caption" color="text.secondary">{u.specialty ?? ROLE_LABEL[u.role]}</Typography></Box>
                </ButtonBase>
              ))}
            </Stack>
          </Collapse>
        </Box>
      </Stack>
    </Box>
  );
}
