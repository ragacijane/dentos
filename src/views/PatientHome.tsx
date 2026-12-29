import { useState } from 'react';
import { Box, Button, ButtonBase, List, ListItem, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { Add, Check, MedicationOutlined } from '@mui/icons-material';
import { EmptyState, PageHeader, Panel, ResponsiveDialog, Tag } from '@/components/common/ui';
import { doctorName, visibleAppointments } from '@/lib/access';
import { APPOINTMENT_STATUS, doseTimes, frequencyLabel, isTherapyActive, therapyEnd } from '@/lib/dental';
import { daysBetween, friendlyDate, now, plural, shortDate, time, today } from '@/lib/format';
import { Link } from '@/lib/router';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';
import { brand } from '@/theme';

export function PatientHome() {
  const { state, user, actions, findUser, findService } = useSession();
  const { open, toast } = useDialogs();
  const [cancelId, setCancelId] = useState<string | null>(null);
  const upcoming = visibleAppointments(state, user).filter((a) => a.start >= now() && ['requested', 'confirmed', 'arrived'].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start));
  const [next, ...later] = upcoming;
  const therapies = state.exams.filter((e) => e.patientId === user.patientId).flatMap((e) => e.therapies.filter((t) => isTherapyActive(t, e.date)).map((t) => ({ ...t, start: e.date })));
  const latest = state.exams.find((e) => e.patientId === user.patientId);
  const daysLeft = next ? daysBetween(today(), next.start) : 0;
  const cancel = () => {
    const a = state.appointments.find((x) => x.id === cancelId)!;
    actions.saveAppointment({ ...a, status: 'cancelled' });
    setCancelId(null);
    toast('Termin je otkazan.');
  };

  return (
    <>
      <PageHeader title={`Dobrodošli, ${user.firstName}`} actions={<Button variant="contained" size="large" startIcon={<Add />} onClick={() => open({ type: 'booking' })}>Zakaži termin</Button>} />
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.2fr) minmax(0, 1fr)' }, gridTemplateRows: { lg: 'auto 1fr' }, gridTemplateAreas: { xs: '"next" "therapy" "more"', lg: '"next therapy" "more therapy"' } }}>
          <Paper elevation={0} sx={{ gridArea: 'next', bgcolor: brand.deep, color: '#fff', borderRadius: 3, p: { xs: 2.5, md: 3 } }}>
            {next ? (
              <>
                <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                  <Typography sx={{ color: '#B9D2D1' }}>Naredni termin{daysLeft > 1 ? ` za ${plural(daysLeft, ['dan', 'dana', 'dana'])}` : ''}</Typography>
                  <Tag tone={APPOINTMENT_STATUS[next.status].tone} label={next.status === 'requested' ? 'Čeka potvrdu' : APPOINTMENT_STATUS[next.status].label} />
                </Stack>
                <Typography variant="h1" component="h2" sx={{ mt: 1, fontSize: { xs: '1.75rem', md: '2.25rem' } }}>{friendlyDate(next.start)} u {time(next.start)}</Typography>
                <Typography sx={{ mt: 1 }}>{findService(next.serviceId)?.name}, {doctorName(findUser(next.doctorId))}</Typography>
                <Typography sx={{ color: '#B9D2D1' }}>{state.settings.address}</Typography>
                <Stack direction="row" sx={{ gap: 1, mt: 2.5, flexWrap: 'wrap' }}>
                  <Button color="inherit" variant="outlined" onClick={() => open({ type: 'booking', rescheduleId: next.id })}>Promeni termin</Button>
                  <Button color="inherit" onClick={() => setCancelId(next.id)}>Otkaži</Button>
                </Stack>
              </>
            ) : (
              <>
                <Typography variant="h5" component="h2">Nemate zakazan termin</Typography>
                <Typography sx={{ color: '#B9D2D1', mt: 0.5, mb: 2 }}>Kontrola se preporučuje na šest meseci.</Typography>
                <Button color="inherit" variant="outlined" onClick={() => open({ type: 'booking' })}>Pronađi slobodan termin</Button>
              </>
            )}
          </Paper>
        <Stack sx={{ gridArea: 'more', gap: 2, minWidth: 0 }}>
          {later.length > 0 && (
            <Panel title="Ostali termini">
              <List disablePadding>
                {later.map((a) => (
                  <ListItem key={a.id} disableGutters secondaryAction={<Button color="error" size="small" onClick={() => setCancelId(a.id)}>Otkaži</Button>}>
                    <ListItemText primary={`${friendlyDate(a.start)} u ${time(a.start)}`} secondary={`${findService(a.serviceId)?.name}. ${a.status === 'requested' ? 'Čeka potvrdu' : 'Potvrđeno'}`} />
                  </ListItem>
                ))}
              </List>
            </Panel>
          )}
          {latest && (
            <Panel title="Poslednji pregled" action={<Button size="small" component={Link} href="/karton/pregledi">Svi pregledi</Button>}>
              <Typography variant="subtitle1">{latest.title}</Typography>
              <Typography variant="body2" color="text.secondary">{shortDate(latest.date)} {doctorName(findUser(latest.doctorId))}</Typography>
              {latest.advice && <Typography sx={{ mt: 1.5 }}>{latest.advice}</Typography>}
              {latest.plan && <Typography sx={{ mt: 1 }}><b>Sledeće:</b> {latest.plan}</Typography>}
            </Panel>
          )}
        </Stack>
        <Panel title="Terapija za danas" sx={{ gridArea: 'therapy' }}>
          {therapies.length === 0 && <EmptyState icon={<MedicationOutlined />} title="Trenutno nemate terapiju" text="Kada vam doktor propiše lek, ovde ćete videti kada ga uzimate." />}
          <Stack sx={{ gap: 2.5 }}>
            {therapies.map((t) => {
              const end = therapyEnd(t, t.start);
              return (
                <Box key={t.id}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                    <Typography variant="subtitle1">{t.medication}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>do {shortDate(end)}</Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">{t.dosage}, {frequencyLabel(t)}. {t.instructions}</Typography>
                  {t.everyHours > 0 && (
                    <Stack direction="row" sx={{ gap: 1, mt: 1, flexWrap: 'wrap' }}>
                      {doseTimes(t).map((at) => {
                        const key = `${t.id}|${today()}|${at}`;
                        const taken = !!state.doses[key];
                        const late = !taken && `${today()}T${at}` < now();
                        return (
                          <ButtonBase key={at} aria-pressed={taken} aria-label={`${t.medication} u ${at}, ${taken ? 'uzeto' : 'nije uzeto'}`} onClick={() => actions.toggleDose(key)} sx={{ flex: '1 1 84px', minHeight: 56, borderRadius: 2, border: 1, gap: 0.75, borderColor: taken ? 'success.main' : late ? 'warning.main' : 'divider', bgcolor: taken ? '#E2F3E8' : late ? '#FFF6EA' : '#fff', color: taken ? '#125C33' : 'text.primary', '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
                            {taken && <Check fontSize="small" />}
                            <Box><Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{at}</Typography><Typography variant="caption">{taken ? 'Uzeto' : late ? 'Označi' : 'Kasnije'}</Typography></Box>
                          </ButtonBase>
                        );
                      })}
                    </Stack>
                  )}
                </Box>
              );
            })}
          </Stack>
        </Panel>
      </Box>
      {cancelId && (
        <ResponsiveDialog title="Otkazati termin?" maxWidth="xs" onClose={() => setCancelId(null)} actions={<><Button onClick={() => setCancelId(null)}>Zadrži termin</Button><Button color="error" variant="contained" onClick={cancel}>Otkaži termin</Button></>}>
          <Typography>Ordinacija će odmah dobiti obaveštenje, a vreme postaje slobodno za druge pacijente.</Typography>
        </ResponsiveDialog>
      )}
    </>
  );
}
