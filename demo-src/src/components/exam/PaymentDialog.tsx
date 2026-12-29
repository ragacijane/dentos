import { useState } from 'react';
import { Button, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import type { PaymentMethod } from '@/types';
import { ResponsiveDialog } from '@/components/common/ui';
import { examDue, examPaid, examTotal } from '@/lib/dental';
import { fullName, money } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export function PaymentDialog({ examId, onClose }: { examId: string; onClose: () => void }) {
  const { state, actions, findPatient } = useSession();
  const { toast } = useDialogs();
  const exam = state.exams.find((e) => e.id === examId)!;
  const due = examDue(exam);
  const [amount, setAmount] = useState(String(due));
  const [method, setMethod] = useState<PaymentMethod>('kartica');
  const value = Number(amount);
  const invalid = !(value > 0 && value <= due);
  const submit = () => {
    actions.addPayment(examId, value, method);
    toast(`Uplata od ${money(value)} je evidentirana.`);
    onClose();
  };
  return (
    <ResponsiveDialog title="Evidentiraj uplatu" maxWidth="xs" onClose={onClose} actions={<><Button onClick={onClose}>Odustani</Button><Button variant="contained" disabled={invalid} onClick={submit}>Evidentiraj</Button></>}>
      <Stack sx={{ gap: 2 }}>
        <Typography>{fullName(findPatient(exam.patientId))}, {exam.title}. Ukupno {money(examTotal(exam))}, do sada plaćeno {money(examPaid(exam))}.</Typography>
        <TextField id="uplata-iznos" label="Iznos (RSD)" type="number" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} error={invalid} helperText={invalid ? `Unesite iznos do ${money(due)}` : ' '} />
        <ToggleButtonGroup exclusive fullWidth value={method} onChange={(_, v) => v && setMethod(v)} aria-label="Način plaćanja">
          {(['kartica', 'gotovina', 'prenos'] as const).map((m) => <ToggleButton key={m} value={m}>{m}</ToggleButton>)}
        </ToggleButtonGroup>
      </Stack>
    </ResponsiveDialog>
  );
}
