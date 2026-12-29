/** Dijalozi koji se otvaraju sa više mesta. Iscrtava ih components/common/DialogHost.tsx. */
import { createContext, useContext } from 'react';
import type { Attachment, Examination } from '@/types';

export type DialogState =
  | { type: 'exam'; patientId: string; exam?: Examination; tooth?: number; appointmentId?: string }
  | { type: 'appointment'; id?: string; patientId?: string; doctorId?: string; start?: string }
  | { type: 'booking'; rescheduleId?: string }
  | { type: 'patient'; id?: string }
  | { type: 'report'; examId: string }
  | { type: 'payment'; examId: string }
  | { type: 'images'; patientId: string; images: Attachment[]; index: number };

export interface Dialogs {
  open: (dialog: DialogState) => void;
  toast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}
export const DialogsContext = createContext<Dialogs>({ open: () => {}, toast: () => {} });
export const useDialogs = () => useContext(DialogsContext);
