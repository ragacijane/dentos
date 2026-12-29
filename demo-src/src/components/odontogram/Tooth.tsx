import type { Surface, SurfaceStatus, ToothState } from '@/types';
import { isRightSide, isUpper, SURFACES, surfaceName, TOOTH_STATUS, toothKind } from '@/lib/dental';
import { LOWER_MOLAR, SHAPES } from '@/components/odontogram/toothShapes';

export const shapeOf = (tooth: number) => {
  const kind = toothKind(tooth);
  return kind === 'molar' && !isUpper(tooth) ? LOWER_MOLAR : SHAPES[kind];
};

/** Bočni prikaz zuba. Svaki status ima i oblik, ne samo boju. */
export function ToothDrawing({ tooth, state }: { tooth: number; state: ToothState }) {
  const { width, crown, roots, canals, detail } = shapeOf(tooth);
  const { status, surfaces } = state;
  const color = TOOTH_STATUS[status].color;
  const mid = width / 2;
  const marks = Object.values(surfaces);
  const hasFilling = status === 'filling' || (status !== 'crown' && marks.includes('filling'));
  const hasCaries = status === 'caries' || marks.includes('caries');
  const gone = status === 'extracted';

  return (
    <svg viewBox={`0 0 ${width} 112`} width="100%" style={{ display: 'block' }} aria-hidden>
      <g transform={isUpper(tooth) ? undefined : 'translate(0 112) scale(1 -1)'}>
        {status === 'implant' ? (
          <g fill="#D9D2EE" stroke={color} strokeWidth="1.4" strokeLinejoin="round">
            <path d={`M${mid - 6} 58 L${mid - 6} 24 Q${mid} 12 ${mid + 6} 24 L${mid + 6} 58 Z`} />
            {[26, 33, 40, 47, 54].map((y) => <path key={y} d={`M${mid - 9} ${y + 3} L${mid + 9} ${y}`} strokeWidth="2.2" />)}
          </g>
        ) : (
          <path d={roots} fill={gone ? 'none' : '#F3E3C6'} stroke={gone ? '#A9B8BA' : '#B79C6E'} strokeWidth="1.2" strokeDasharray={gone ? '3 3' : undefined} />
        )}
        {status === 'treated' && <path d={canals} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" />}
        <path
          d={crown}
          fill={gone ? 'none' : status === 'crown' ? '#F2D27A' : '#FFFFFF'}
          stroke={gone ? '#A9B8BA' : status === 'crown' ? color : '#7F9598'}
          strokeWidth={status === 'crown' ? 2 : 1.3}
          strokeDasharray={gone ? '3 3' : undefined}
        />
        {!gone && <path d={detail} fill="none" stroke={status === 'crown' ? color : '#B9C7C9'} strokeWidth="1.3" strokeLinecap="round" />}
        {hasFilling && <path d={`M${mid - 8} 101 C${mid - 9} 90 ${mid - 4} 86 ${mid} 88 C${mid + 5} 85 ${mid + 9} 91 ${mid + 8} 101 Q${mid} 98 ${mid - 8} 101 Z`} fill={TOOTH_STATUS.filling.color} />}
        {hasCaries && <path d={`M${mid + 1} 92 c-5 -7 -1 -12 5 -11 c6 0 7 6 4 10 c-2 4 -6 5 -9 1 Z`} fill={TOOTH_STATUS.caries.color} />}
        {gone && <path d={`M${mid - 9} 74 L${mid + 9} 94 M${mid + 9} 74 L${mid - 9} 94`} stroke={color} strokeWidth="2.4" strokeLinecap="round" />}
      </g>
    </svg>
  );
}

const POLYGONS = { top: '1,1 39,1 28,12 12,12', bottom: '1,39 39,39 28,28 12,28', left: '1,1 12,12 12,28 1,39', right: '39,1 28,12 28,28 39,39', center: '12,12 28,12 28,28 12,28' };
/** Vestibularna strana je uvek spolja, a mezijalna ka sredini vilice. */
const surfacePolygon = (tooth: number, s: Surface) => {
  const outerTop = isUpper(tooth);
  const mesialRight = isRightSide(tooth);
  if (s === 'O') return POLYGONS.center;
  if (s === 'V') return outerTop ? POLYGONS.top : POLYGONS.bottom;
  if (s === 'L') return outerTop ? POLYGONS.bottom : POLYGONS.top;
  return (s === 'M') === mesialRight ? POLYGONS.right : POLYGONS.left;
};

interface SurfaceMapProps {
  tooth: number;
  surfaces: Partial<Record<Surface, SurfaceStatus>>;
  onSelect?: (surface: Surface) => void;
  disabled?: boolean;
  labels?: boolean;
}
/** Pet površina zuba gledano odozgo. */
export function SurfaceMap({ tooth, surfaces, onSelect, disabled, labels }: SurfaceMapProps) {
  const position: Record<string, [number, number]> = {
    [POLYGONS.top]: [20, 9.4], [POLYGONS.bottom]: [20, 35.8], [POLYGONS.left]: [6.5, 22.4], [POLYGONS.right]: [33.5, 22.4], [POLYGONS.center]: [20, 22.4],
  };
  return (
    <svg viewBox="0 0 40 40" width="100%" style={{ display: 'block', opacity: disabled ? 0.3 : 1 }} aria-hidden={!onSelect}>
      {SURFACES.map((s) => {
        const mark = surfaces[s];
        const points = surfacePolygon(tooth, s);
        const [x, y] = position[points];
        const active = onSelect && !disabled;
        return (
          <g
            key={s}
            role={active ? 'button' : undefined}
            tabIndex={active ? 0 : undefined}
            aria-label={active ? `Zub ${tooth}, ${surfaceName(s, tooth)} površina${mark ? `, ${TOOTH_STATUS[mark].label}` : ''}` : undefined}
            aria-pressed={active ? !!mark : undefined}
            onClick={active ? () => onSelect(s) : undefined}
            onKeyDown={active ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(s); } } : undefined}
            style={{ cursor: active ? 'pointer' : undefined }}
          >
            <polygon points={points} fill={mark ? TOOTH_STATUS[mark].color : '#fff'} stroke="#8CA0A3" strokeWidth={labels ? 0.7 : 1.4} strokeLinejoin="round" />
            {labels && <text x={x} y={y} textAnchor="middle" fontSize="6.5" fontWeight="700" fill={mark ? '#fff' : '#53686C'} pointerEvents="none">{s}</text>}
          </g>
        );
      })}
    </svg>
  );
}
