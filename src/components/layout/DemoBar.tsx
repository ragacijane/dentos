import { useState } from 'react';
import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import { RestartAlt } from '@mui/icons-material';
import type { Role } from '@/types';
import { ResponsiveDialog } from '@/components/common/ui';
import { ROLE_LABEL } from '@/lib/access';
import { useRouter } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';
import { brand } from '@/theme';

/** Glavni demo nalog za svaku rolu. */
export const DEMO_ACCOUNT: Record<Role, string> = { admin: 'u-jelena', doctor: 'u-elena', patient: 'u-milan' };

/** Traka za isprobavanje rola. Postoji samo u demou, u produkciji se uklanja. */
export function DemoBar() {
  const { user, signIn, actions } = useSession();
  const { push } = useRouter();
  const { toast } = useDialogs();
  const [confirm, setConfirm] = useState(false);
  const switchTo = (role: Role) => {
    if (role === user.role) return;
    push('/');
    signIn(DEMO_ACCOUNT[role]);
  };
  return (
    <Box component="aside" aria-label="Demo kontrole" className="no-print" sx={{ bgcolor: '#F6C667', color: '#33240A', px: { xs: 1, sm: 2 }, display: 'flex', alignItems: 'center', gap: 1, minHeight: 44 }}>
      <Typography variant="body2" sx={{ fontWeight: 700, display: { xs: 'none', sm: 'block' } }}>Demo, prikaz kao:</Typography>
      <Stack direction="row" sx={{ gap: 0.5 }}>
        {(Object.keys(ROLE_LABEL) as Role[]).map((role) => (
          <ButtonBase key={role} onClick={() => switchTo(role)} aria-pressed={user.role === role} sx={{ height: 36, px: 1.5, borderRadius: 1.5, font: 'inherit', fontSize: 14, fontWeight: 700, bgcolor: user.role === role ? brand.deep : 'transparent', color: user.role === role ? '#fff' : 'inherit', '&.Mui-focusVisible': { outline: '2px solid #33240A' } }}>
            {ROLE_LABEL[role]}
          </ButtonBase>
        ))}
      </Stack>
      <Box sx={{ flex: 1 }} />
      <Button size="small" color="inherit" startIcon={<RestartAlt />} onClick={() => setConfirm(true)}>Resetuj</Button>
      {confirm && (
        <ResponsiveDialog
          title="Vratiti početne podatke?"
          maxWidth="xs"
          onClose={() => setConfirm(false)}
          actions={
            <>
              <Button onClick={() => setConfirm(false)}>Odustani</Button>
              <Button variant="contained" onClick={() => { actions.reset(); setConfirm(false); push('/'); toast('Demo podaci su vraćeni na početak.'); }}>Vrati podatke</Button>
            </>
          }
        >
          <Typography>Sve izmene koje ste napravili u ovom pregledaču biće obrisane.</Typography>
        </ResponsiveDialog>
      )}
    </Box>
  );
}
