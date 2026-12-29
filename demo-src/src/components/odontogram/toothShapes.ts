/**
 * Vektorski oblici zuba. Crtani su za gornju vilicu (koren gore, kruna dole);
 * donji zubi se dobijaju preslikavanjem. Visina je uvek 112.
 */
import type { ToothKind } from '@/lib/dental';

export interface ToothShape {
  width: number;
  crown: string;
  roots: string;
  canals: string;
  /** Linije reljefa na kruni */
  detail: string;
}

const singleRoot = (tip: number, w: number) => {
  const c = w / 2;
  return `M${c - 9} 68 C${c - 9} 48 ${c - 6} ${tip + 16} ${c - 1} ${tip} C${c + 1} ${tip - 4} ${c + 4} ${tip - 1} ${c + 4} ${tip + 4} C${c + 7} ${tip + 24} ${c + 9} 48 ${c + 9} 68 Z`;
};
const singleCanal = (tip: number, w: number) => `M${w / 2 + 1} ${tip + 7} C${w / 2 + 1} 35 ${w / 2} 50 ${w / 2} 72`;

const UPPER_MOLAR_ROOTS =
  'M7 68 C4 48 4 26 9 13 C11 7 15 9 16 15 C17 29 17 39 18 47 C19 35 19 22 20 13 C21 7 24 7 25 13 C26 22 26 35 26 47 C27 39 27 29 28 15 C29 9 33 7 35 13 C40 26 40 48 37 68 Z';
const LOWER_MOLAR_ROOTS =
  'M7 68 C4 48 4 28 10 14 C12 8 17 10 18 17 C19 32 20 42 22 50 C24 42 25 32 26 17 C27 10 32 8 34 14 C40 28 40 48 37 68 Z';
const MOLAR_CROWN = 'M6 65 C2 75 1 89 5 98 C8 105 15 104 22 100 C29 104 36 105 39 98 C43 89 42 75 38 65 C30 60 14 60 6 65 Z';

export const SHAPES: Record<ToothKind, ToothShape> = {
  central: { width: 34, roots: singleRoot(14, 34), canals: singleCanal(14, 34), crown: 'M8 63 C5 75 3 91 3 101 C4 107 30 107 31 101 C31 91 29 75 26 63 C21 58 13 58 8 63 Z', detail: 'M12 92 L12 99 M22 92 L22 99' },
  incisor: { width: 27, roots: singleRoot(18, 27), canals: singleCanal(18, 27), crown: 'M5 63 C3 75 2 91 3 100 C4 105 23 105 24 100 C25 91 24 75 22 63 C18 59 9 59 5 63 Z', detail: 'M13 92 L13 98' },
  canine: { width: 30, roots: singleRoot(5, 30), canals: singleCanal(5, 30), crown: 'M6 63 C2 75 1 86 5 94 L13 106 C14.5 108 16 108 17 106 L25 94 C29 86 28 75 24 63 C19 58 11 58 6 63 Z', detail: 'M15 78 L15 98' },
  premolar: { width: 31, roots: singleRoot(13, 31), canals: singleCanal(13, 31), crown: 'M6 64 C2 75 1 87 5 95 C9 102 12 105 15.5 105 C19 105 22 102 26 95 C30 87 29 75 25 64 C20 59 11 59 6 64 Z', detail: 'M9 90 C12 95 19 95 22 90' },
  molar: { width: 44, roots: UPPER_MOLAR_ROOTS, canals: 'M12 19 C12 40 14 54 17 72 M22.5 16 L22 72 M32 19 C32 40 30 54 27 72', crown: MOLAR_CROWN, detail: 'M9 89 C13 95 18 94 22 89 C26 94 31 95 35 89 M22 89 L22 96' },
};
export const LOWER_MOLAR: ToothShape = { ...SHAPES.molar, roots: LOWER_MOLAR_ROOTS, canals: 'M13 20 C13 42 15 56 18 72 M31 20 C31 42 29 56 26 72' };
