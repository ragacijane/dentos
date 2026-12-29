import { useState } from 'react';
import { Box, Button, ButtonBase, Collapse, Paper, Stack, Typography } from '@mui/material';
import { DescriptionOutlined, EditOutlined, ExpandMore, PaymentsOutlined } from '@mui/icons-material';
import type { Examination } from '@/types';
import { Detail, Tag } from '@/components/common/ui';
import { Xray } from '@/components/imaging/Xray';
import { doctorName } from '@/lib/access';
import { examDue, examTotal, frequencyLabel, PAYMENT_STATUS, paymentStatus, surfaceName, TREATMENT_STATUS, VISIT_TYPE } from '@/lib/dental';
import { longDate, money, time } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

/** Jedna stavka u istoriji pregleda. */
export function ExamCard({ exam, editable, defaultOpen = false }: { exam: Examination; editable: boolean; defaultOpen?: boolean }) {
  const { state, findUser } = useSession();
  const { open } = useDialogs();
  const [expanded, setExpanded] = useState(defaultOpen);
  const status = TREATMENT_STATUS[exam.status];
  const payment = PAYMENT_STATUS[paymentStatus(exam)];
  return (
    <Paper variant="outlined" component="article" sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <ButtonBase onClick={() => setExpanded(!expanded)} aria-expanded={expanded} sx={{ width: '100%', p: 2, textAlign: 'left', display: 'flex', gap: 1, alignItems: 'flex-start', '&.Mui-focusVisible': { bgcolor: 'action.hover' } }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">{longDate(exam.date)} u {time(exam.date)}</Typography>
          <Typography variant="h6" component="h3">{exam.title}</Typography>
          <Typography variant="body2" color="text.secondary">{doctorName(findUser(exam.doctorId))}, {VISIT_TYPE[exam.type].toLowerCase()}</Typography>
          <Stack direction="row" sx={{ mt: 1, gap: 0.75, flexWrap: 'wrap' }}>
            <Tag tone={status.tone} label={status.label} />
            <Tag tone={payment.tone} label={payment.label} />
            {exam.teeth.map((w) => <Tag key={w.tooth} label={`Zub ${w.tooth}`} />)}
          </Stack>
        </Box>
        <ExpandMore sx={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </ButtonBase>
      <Collapse in={expanded} unmountOnExit>
        <Stack sx={{ px: 2, pb: 2, gap: 2 }}>
          <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <Detail label="Dijagnoza">{exam.diagnosis}</Detail>
            <Detail label="Plan">{exam.plan}</Detail>
            <Box sx={{ gridColumn: '1 / -1' }}><Detail label="Opis rada">{exam.description}</Detail></Box>
            {exam.teeth.some((w) => w.surfaces.length) && <Detail label="Površine">{exam.teeth.filter((w) => w.surfaces.length).map((w) => `${w.tooth}: ${w.surfaces.map((s) => surfaceName(s, w.tooth)).join(', ')}`).join('; ')}</Detail>}
            {exam.materials.length > 0 && <Detail label="Materijali">{exam.materials.join(', ')}</Detail>}
          </Box>
          {exam.attachments.length > 0 && (
            <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
              {exam.attachments.map((a, index) => (
                <Box key={a.id} component="button" type="button" onClick={() => open({ type: 'images', patientId: exam.patientId, images: exam.attachments, index })} sx={{ p: 0, border: 0, bgcolor: 'transparent', textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }}>
                  <Box sx={{ aspectRatio: '2 / 1', borderRadius: 2, overflow: 'hidden' }}><Xray image={a} chart={state.teeth[exam.patientId]} /></Box>
                  <Typography variant="caption">{a.title}</Typography>
                </Box>
              ))}
            </Box>
          )}
          {exam.therapies.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Propisana terapija</Typography>
              {exam.therapies.map((t) => <Typography key={t.id} variant="body2" sx={{ mb: 0.5 }}><b>{t.medication}</b>, {t.dosage} {frequencyLabel(t)}, {t.days} dana. {t.instructions}</Typography>)}
            </Box>
          )}
          {exam.advice && <Typography variant="body2" sx={{ p: 1.5, bgcolor: 'background.default', borderRadius: 2 }}>{exam.advice}</Typography>}
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Typography sx={{ mr: 'auto', fontWeight: 700 }}>{money(examTotal(exam))}{examDue(exam) > 0 && <Typography component="span" color="error" sx={{ ml: 1, fontWeight: 600 }}>ostaje {money(examDue(exam))}</Typography>}</Typography>
            {editable && examDue(exam) > 0 && <Button size="small" startIcon={<PaymentsOutlined />} onClick={() => open({ type: 'payment', examId: exam.id })}>Uplata</Button>}
            {editable && <Button size="small" startIcon={<EditOutlined />} onClick={() => open({ type: 'exam', patientId: exam.patientId, exam })}>Izmeni</Button>}
            <Button size="small" variant="outlined" startIcon={<DescriptionOutlined />} onClick={() => open({ type: 'report', examId: exam.id })}>Izveštaj i recept</Button>
          </Stack>
        </Stack>
      </Collapse>
    </Paper>
  );
}
