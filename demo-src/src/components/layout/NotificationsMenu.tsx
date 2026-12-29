import { useState } from 'react';
import { Badge, Box, Button, IconButton, List, ListItemButton, ListItemText, Popover, Stack, Typography } from '@mui/material';
import { NotificationsNoneOutlined } from '@mui/icons-material';
import { friendlyDate, time } from '@/lib/format';
import { useRouter } from '@/lib/router';
import { useSession } from '@/store/DemoStore';

export function NotificationsMenu() {
  const { state, user, actions } = useSession();
  const { push } = useRouter();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const items = state.notifications.filter((n) => n.userId === user.id).slice(0, 20);
  const unread = items.filter((n) => !n.read);
  return (
    <>
      <IconButton color="inherit" onClick={(e) => setAnchor(e.currentTarget)} aria-label={`Obaveštenja, nepročitanih: ${unread.length}`}>
        <Badge badgeContent={unread.length} color="error"><NotificationsNoneOutlined /></Badge>
      </IconButton>
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: { width: 360, maxWidth: 'calc(100vw - 32px)', borderRadius: 3 } } }}>
        <Stack direction="row" sx={{ px: 2, pt: 1.5, pb: 1, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">Obaveštenja</Typography>
          {unread.length > 0 && <Button size="small" onClick={() => actions.markRead(unread.map((n) => n.id))}>Označi pročitano</Button>}
        </Stack>
        {items.length === 0 && <Typography color="text.secondary" sx={{ px: 2, pb: 3 }}>Nema obaveštenja.</Typography>}
        <List disablePadding sx={{ maxHeight: 420, overflow: 'auto' }}>
          {items.map((n) => (
            <ListItemButton key={n.id} divider onClick={() => { actions.markRead([n.id]); setAnchor(null); push(n.href); }} sx={{ alignItems: 'flex-start', gap: 1.5 }}>
              <Box sx={{ width: 8, height: 8, mt: 1.25, borderRadius: '50%', flexShrink: 0, bgcolor: n.read ? 'transparent' : 'primary.main' }} />
              <ListItemText primary={n.text} secondary={<>{n.detail}<br />{friendlyDate(n.createdAt)}, {time(n.createdAt)}</>} slotProps={{ primary: { sx: { fontWeight: n.read ? 500 : 700 } } }} />
            </ListItemButton>
          ))}
        </List>
      </Popover>
    </>
  );
}
