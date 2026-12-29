import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { AppointmentDialog } from '@/components/appointments/AppointmentDialog';
import { BookingDialog } from '@/components/appointments/BookingDialog';
import { ExamEditor } from '@/components/exam/ExamEditor';
import { PaymentDialog } from '@/components/exam/PaymentDialog';
import { ReportDialog } from '@/components/exam/ReportDialog';
import { ImageViewer } from '@/components/imaging/ImageViewer';
import { PatientForm } from '@/components/patient/PatientForm';
import { DialogsContext } from '@/store/dialogs';
import type { Dialogs, DialogState } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

/** Jedno mesto za sve globalne dijaloge i obaveštenja o uspehu. */
export function DialogHost({ children }: { children: ReactNode }) {
  const { state } = useSession();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'success' | 'error' | 'info' } | null>(null);
  const [visible, setVisible] = useState(false);
  const close = useCallback(() => setDialog(null), []);
  const value = useMemo<Dialogs>(() => ({ open: setDialog, toast: (text, tone = 'success') => { setMessage({ text, tone }); setVisible(true); } }), []);

  return (
    <DialogsContext.Provider value={value}>
      {children}
      {dialog?.type === 'exam' && <ExamEditor {...dialog} onClose={close} />}
      {dialog?.type === 'appointment' && <AppointmentDialog key={dialog.id} {...dialog} onClose={close} />}
      {dialog?.type === 'booking' && <BookingDialog rescheduleId={dialog.rescheduleId} onClose={close} />}
      {dialog?.type === 'patient' && <PatientForm id={dialog.id} onClose={close} />}
      {dialog?.type === 'report' && <ReportDialog examId={dialog.examId} onClose={close} />}
      {dialog?.type === 'payment' && <PaymentDialog examId={dialog.examId} onClose={close} />}
      {dialog?.type === 'images' && <ImageViewer images={dialog.images} index={dialog.index} chart={state.teeth[dialog.patientId]} onClose={close} />}
      <Snackbar open={visible} autoHideDuration={4000} onClose={(_, reason) => reason !== 'clickaway' && setVisible(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} sx={{ bottom: { xs: 84, md: 24 } }}>
        <Alert severity={message?.tone} variant="filled" onClose={() => setVisible(false)} sx={{ width: '100%' }}>{message?.text}</Alert>
      </Snackbar>
    </DialogsContext.Provider>
  );
}
