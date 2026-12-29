import { useState } from 'react';
import { List, ListItemButton, ListItemText, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { MedicationOutlined } from '@mui/icons-material';
import { EmptyState, PageHeader, Panel, Tag } from '@/components/common/ui';
import { frequencyLabel, isTherapyActive, therapyEnd } from '@/lib/dental';
import { fullName, shortDate } from '@/lib/format';
import { Link } from '@/lib/router';
import { useSession } from '@/store/DemoStore';

export function TherapiesView() {
  const { state, user, findPatient } = useSession();
  const [filter, setFilter] = useState<'active' | 'all'>('active');
  const rows = state.exams
    .filter((e) => e.doctorId === user.id)
    .flatMap((e) => e.therapies.map((t) => ({ ...t, exam: e, active: isTherapyActive(t, e.date) })))
    .filter((t) => filter === 'all' || t.active);
  return (
    <>
      <PageHeader title="Terapije" subtitle="Lekovi koje ste propisali" actions={<ToggleButtonGroup exclusive size="small" value={filter} onChange={(_, v) => v && setFilter(v)} aria-label="Filter"><ToggleButton value="active" sx={{ px: 2 }}>Aktivne</ToggleButton><ToggleButton value="all" sx={{ px: 2 }}>Sve</ToggleButton></ToggleButtonGroup>} />
      <Panel>
        {rows.length === 0 && <EmptyState icon={<MedicationOutlined />} title="Nema terapija za prikaz" text="Terapija se propisuje uz pregled." />}
        <List disablePadding sx={{ mx: -1.5 }}>
          {rows.map((t) => (
            <ListItemButton key={t.id} component={Link} href={`/pacijenti/${t.exam.patientId}/terapije`} sx={{ gap: 2, borderRadius: 2 }}>
              <ListItemText primary={`${fullName(findPatient(t.exam.patientId))}, ${t.medication}`} secondary={`${t.dosage} ${frequencyLabel(t)}, do ${shortDate(therapyEnd(t, t.exam.date))}`} slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
              <Tag tone={t.active ? 'success' : 'default'} label={t.active ? 'Aktivna' : 'Završena'} />
            </ListItemButton>
          ))}
        </List>
      </Panel>
    </>
  );
}
