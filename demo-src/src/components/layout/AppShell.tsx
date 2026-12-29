import { useState } from 'react';
import type { ReactNode } from 'react';
import { BottomNavigation, BottomNavigationAction, Box, ButtonBase, Divider, Drawer, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Menu, MenuItem, Paper, Typography, useMediaQuery, useTheme } from '@mui/material';
import { ExpandMore, Logout, MoreHoriz } from '@mui/icons-material';
import { Logo, ToothMark } from '@/components/common/Logo';
import { PersonAvatar } from '@/components/common/ui';
import { DemoBar } from '@/components/layout/DemoBar';
import { isActive, NAVIGATION } from '@/components/layout/navigation';
import { NotificationsMenu } from '@/components/layout/NotificationsMenu';
import { PatientSearch } from '@/components/layout/PatientSearch';
import { doctorName, ROLE_LABEL } from '@/lib/access';
import { fullName } from '@/lib/format';
import { Link, useRouter } from '@/lib/router';
import { useSession } from '@/store/DemoStore';
import { brand } from '@/theme';

/** Okvir aplikacije: bočni meni (desktop), uska traka (tablet), donja navigacija (telefon). */
export function AppShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('md'));
  const rail = useMediaQuery(theme.breakpoints.between('md', 'lg'));
  const { user } = useSession();
  const { path, push } = useRouter();
  const [more, setMore] = useState(false);

  const items = NAVIGATION[user.role];
  const bottom = items.length > 5 ? items.slice(0, 4) : items;
  const overflow = items.slice(bottom.length);
  const current = bottom.find((i) => isActive(path, i.href))?.href ?? (overflow.some((i) => isActive(path, i.href)) ? 'more' : false);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box className="no-print" sx={{ position: 'sticky', top: 0, zIndex: 'appBar' }}>
        <DemoBar />
        <Box component="header" sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 2 }, height: 64, px: { xs: 1.5, md: 3 }, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Box sx={{ width: { md: 52, lg: 216 }, flexShrink: 0, display: { xs: user.role === 'patient' ? 'block' : 'none', sm: 'block' } }}>
            {rail ? <ToothMark /> : <Logo color={brand.deep} />}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>{user.role !== 'patient' && <PatientSearch />}</Box>
          <NotificationsMenu />
          <UserMenu />
        </Box>
      </Box>

      <Box sx={{ display: 'flex', flex: 1 }}>
        {!phone && (
          <Box component="nav" aria-label="Glavni meni" className="no-print" sx={{ width: rail ? 84 : 240, flexShrink: 0, bgcolor: brand.deep, color: '#D5E5E4', p: 1.5 }}>
            <List disablePadding sx={{ position: 'sticky', top: 120, display: 'grid', gap: 0.5 }}>
              {items.map((item) => {
                const active = isActive(path, item.href);
                return (
                  <ListItemButton key={item.href} component={Link} href={item.href} aria-current={active ? 'page' : undefined} sx={{ borderRadius: 2, minHeight: 46, flex: 'none', flexDirection: rail ? 'column' : 'row', px: rail ? 0.5 : 1.5, bgcolor: active ? '#fff' : 'transparent', color: active ? brand.deep : 'inherit', '&:hover': { bgcolor: active ? '#fff' : brand.deepSoft } }}>
                    <ListItemIcon sx={{ minWidth: rail ? 0 : 38, color: active ? 'primary.main' : 'inherit' }}>{item.icon}</ListItemIcon>
                    <ListItemText primary={rail ? item.short ?? item.label.split(' ').pop() : item.label} slotProps={{ primary: { sx: { fontWeight: 600, fontSize: rail ? 12 : 15, textTransform: rail ? 'capitalize' : 'none' } } }} sx={{ m: 0, flex: rail ? 'none' : 1 }} />
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        )}
        <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 3 }, pb: { xs: 12, md: 5 } }}>
          <Box sx={{ maxWidth: 1360, mx: 'auto' }}>{children}</Box>
        </Box>
      </Box>

      {phone && (
        <Paper square elevation={8} className="no-print" sx={{ position: 'fixed', insetInline: 0, bottom: 0, zIndex: 'appBar', pb: 'env(safe-area-inset-bottom)' }}>
          <BottomNavigation component="nav" aria-label="Glavni meni" showLabels value={current} onChange={(_, value) => (value === 'more' ? setMore(true) : push(value))} sx={{ height: 64, '& .MuiBottomNavigationAction-root': { minWidth: 0, px: 0.5 }, '& .MuiBottomNavigationAction-label': { fontSize: '0.8125rem !important', fontWeight: 600 } }}>
            {bottom.map((i) => <BottomNavigationAction key={i.href} value={i.href} label={i.short ?? i.label} icon={i.icon} />)}
            {overflow.length > 0 && <BottomNavigationAction value="more" label="Više" icon={<MoreHoriz />} />}
          </BottomNavigation>
        </Paper>
      )}
      <Drawer anchor="bottom" open={more} onClose={() => setMore(false)} slotProps={{ paper: { sx: { borderRadius: '16px 16px 0 0', pb: 2 } } }}>
        <List subheader={<ListSubheader>Više</ListSubheader>}>
          {overflow.map((i) => (
            <ListItemButton key={i.href} selected={isActive(path, i.href)} onClick={() => { setMore(false); push(i.href); }} sx={{ minHeight: 52 }}>
              <ListItemIcon>{i.icon}</ListItemIcon>
              <ListItemText primary={i.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </Box>
  );
}

function UserMenu() {
  const { user, state, signIn } = useSession();
  const { push } = useRouter();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const others = state.users.filter((u) => u.active && u.id !== user.id);
  const name = user.role === 'doctor' ? doctorName(user) : fullName(user);
  const go = (id: string | null) => {
    setAnchor(null);
    push('/');
    signIn(id);
  };
  return (
    <>
      <ButtonBase onClick={(e) => setAnchor(e.currentTarget)} aria-label={`Nalog: ${name}`} aria-haspopup="menu" sx={{ borderRadius: 2, p: 0.5, gap: 1.25, textAlign: 'left' }}>
        <PersonAvatar person={user} color={user.color} size={38} />
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          <Typography variant="subtitle2" sx={{ lineHeight: 1.25 }}>{name}</Typography>
          <Typography variant="caption" color="text.secondary">{ROLE_LABEL[user.role]}</Typography>
        </Box>
        <ExpandMore fontSize="small" sx={{ display: { xs: 'none', md: 'block' } }} />
      </ButtonBase>
      <Menu open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { width: 300, maxHeight: '75vh', borderRadius: 3 } } }}>
        <Box component="li" sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle1">{name}</Typography>
          <Typography variant="body2" color="text.secondary">{user.email}</Typography>
        </Box>
        <Divider />
        <ListSubheader sx={{ lineHeight: '36px' }}>Drugi demo nalozi</ListSubheader>
        {others.map((u) => (
          <MenuItem key={u.id} onClick={() => go(u.id)} sx={{ gap: 1.5, minHeight: 48 }}>
            <PersonAvatar person={u} color={u.color} size={30} />
            <ListItemText primary={fullName(u)} secondary={ROLE_LABEL[u.role]} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => go(null)} sx={{ minHeight: 48 }}><ListItemIcon><Logout fontSize="small" /></ListItemIcon>Odjavi se</MenuItem>
      </Menu>
    </>
  );
}
