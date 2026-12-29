/** Ulazna tačka demoa. U Next.js je zamenjuje app/layout.tsx. */
import { createRoot } from 'react-dom/client';
import { App } from '@/App';

createRoot(document.getElementById('root')!).render(<App />);
