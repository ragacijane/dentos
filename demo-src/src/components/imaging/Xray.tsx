/**
 * Ilustracije snimaka za demo, iscrtane iz stanja zuba pacijenta.
 * Nisu stvarni rendgenski snimci. U produkciji ih zamenjuje <img> ili DICOM prikaz.
 */
import { useId } from 'react';
import type { Attachment, TeethChart } from '@/types';
import { getTooth, isUpper, QUADRANTS } from '@/lib/dental';
import { shapeOf } from '@/components/odontogram/Tooth';

function XrayTooth({ tooth, chart, id }: { tooth: number; chart?: TeethChart; id: string }) {
  const { status, surfaces } = getTooth(chart, tooth);
  const { width, crown, roots, canals } = shapeOf(tooth);
  if (status === 'extracted') return null;
  const mid = width / 2;
  const dense = '#FBFDFD';
  const marks = Object.values(surfaces);
  return (
    <g transform={`translate(${-mid} -56)`}>
      {status === 'implant' ? (
        <path d={`M${mid - 6} 66 L${mid - 6} 20 Q${mid} 10 ${mid + 6} 20 L${mid + 6} 66 Z M${mid - 9} 30 h18 M${mid - 9} 38 h18 M${mid - 9} 46 h18 M${mid - 9} 54 h18`} fill={dense} stroke={dense} strokeWidth="2.5" />
      ) : (
        <>
          <path d={roots} fill={`url(#${id}-root)`} stroke="#0B0F10" strokeOpacity=".55" strokeWidth="1.6" />
          <path d={canals} fill="none" stroke={status === 'treated' ? dense : '#30383A'} strokeOpacity={status === 'treated' ? 1 : 0.6} strokeWidth={status === 'treated' ? 2.8 : 2.2} strokeLinecap="round" />
        </>
      )}
      <path d={crown} fill={status === 'crown' || status === 'implant' ? dense : `url(#${id}-crown)`} />
      {status !== 'crown' && status !== 'implant' && <ellipse cx={mid} cy="75" rx={width * 0.17} ry="7" fill="#30383A" opacity=".55" />}
      {(status === 'filling' || marks.includes('filling')) && status !== 'crown' && <path d={`M${mid - 9} 103 C${mid - 10} 88 ${mid + 10} 86 ${mid + 9} 103 Z`} fill={dense} />}
      {(status === 'caries' || marks.includes('caries')) && <circle cx={mid + width * 0.26} cy="88" r="5.5" fill="#15191A" opacity=".8" />}
    </g>
  );
}

function Panoramic({ chart, id }: { chart?: TeethChart; id: string }) {
  const place = (tooth: number, index: number) => {
    const u = (index - 7.5) / 7.5;
    const upper = isUpper(tooth);
    const x = 500 + u * 330;
    const smile = 34 * u * u;
    const y = upper ? 205 - smile : 318 - smile * 1.3;
    const angle = upper ? u * -9 : u * 10;
    return <g key={tooth} transform={`translate(${x} ${y}) rotate(${angle}) scale(${upper ? 1 : 0.98} ${upper ? 1 : -0.98})`}><XrayTooth tooth={tooth} chart={chart} id={id} /></g>;
  };
  const { upper, lower } = QUADRANTS.permanent;
  return (
    <>
      <g filter={`url(#${id}-soft)`}>
        <path d="M90 60 C60 190 95 330 190 400 C330 480 670 480 810 400 C905 330 940 190 910 60 L850 70 C860 190 840 270 790 310 C690 380 310 380 210 310 C160 270 140 190 150 70 Z" fill="#8D999B" opacity=".62" />
        <path d="M165 130 C260 50 420 90 500 80 C580 90 740 50 835 130 C820 230 700 210 500 230 C300 210 180 230 165 130 Z" fill="#7D898B" opacity=".5" />
        <path d="M280 60 C340 30 430 50 455 110 C400 150 310 140 280 60 Z M720 60 C660 30 570 50 545 110 C600 150 690 140 720 60 Z" fill="#0A0D0E" opacity=".75" />
        <path d="M210 270 C300 350 700 350 790 270 C780 380 640 420 500 422 C360 420 220 380 210 270 Z" fill="#A6B1B3" opacity=".5" />
        <path d="M500 20 L500 160" stroke="#AEB9BB" strokeWidth="16" opacity=".35" />
      </g>
      <g filter={`url(#${id}-fine)`}>
        {[...upper[0], ...upper[1]].map(place)}
        {[...lower[0], ...lower[1]].map(place)}
      </g>
    </>
  );
}

function Periapical({ tooth, chart, id }: { tooth: number; chart?: TeethChart; id: string }) {
  const upper = isUpper(tooth);
  const row = QUADRANTS.permanent[upper ? 'upper' : 'lower'].flat();
  const at = Math.max(0, row.indexOf(tooth));
  const visible = row.slice(Math.max(0, at - 2), at + 3);
  const widths = visible.map((t) => shapeOf(t).width + 3);
  const center = widths.slice(0, visible.indexOf(tooth)).reduce((s, w) => s + w, 0) + shapeOf(tooth).width / 2;
  let x = 0;
  return (
    <>
      <g filter={`url(#${id}-soft)`}>
        <rect x="-20" y={upper ? -20 : 190} width="1040" height="330" fill="#7F8B8D" opacity=".62" />
        <rect x="-20" y={upper ? 60 : 210} width="1040" height="200" fill="#A5B0B2" opacity=".35" />
      </g>
      <g filter={`url(#${id}-fine)`} transform={`translate(500 250) scale(4 ${upper ? 4 : -4})`}>
        {visible.map((t, i) => {
          const px = x + shapeOf(t).width / 2 - center;
          x += widths[i];
          return <g key={t} transform={`translate(${px} 0)`}><XrayTooth tooth={t} chart={chart} id={id} /></g>;
        })}
      </g>
    </>
  );
}

function Tomography({ id }: { id: string }) {
  const teeth = Array.from({ length: 14 }, (_, i) => {
    const a = Math.PI * (0.06 + (0.88 * i) / 13);
    return { x: 500 - Math.cos(a) * 225, y: 400 - Math.sin(a) * 300, r: Math.abs(i - 6.5) > 3.5 ? 27 : 18 };
  });
  return (
    <>
      <g filter={`url(#${id}-soft)`}>
        <path d="M225 430 C220 170 340 48 500 48 C660 48 780 170 775 430" fill="none" stroke="#929EA0" strokeWidth="98" opacity=".65" />
        <ellipse cx="500" cy="380" rx="150" ry="130" fill="#4C5658" opacity=".5" />
      </g>
      <g filter={`url(#${id}-fine)`}>
        {teeth.map((t, i) => (
          <g key={i}><circle cx={t.x} cy={t.y} r={t.r} fill="#E3EAEB" /><circle cx={t.x} cy={t.y} r={t.r * 0.28} fill="#3A4345" /></g>
        ))}
      </g>
    </>
  );
}

function ClinicalPhoto({ tooth = 16, chart }: { tooth?: number; chart?: TeethChart }) {
  const row = QUADRANTS.permanent[isUpper(tooth) ? 'upper' : 'lower'].flat();
  const at = row.indexOf(tooth);
  const visible = row.slice(Math.max(0, at - 2), at + 3);
  let x = 500 - (visible.reduce((s, t) => s + shapeOf(t).width, 0) * 4.6) / 2;
  return (
    <>
      <rect width="1000" height="500" fill="#7E2F38" />
      <path d="M0 0 H1000 V250 C850 190 760 260 650 215 C560 255 430 190 330 235 C220 195 110 250 0 210 Z" fill="#E08E92" />
      <g transform={isUpper(tooth) ? undefined : 'translate(0 500) scale(1 -1)'}>
        {visible.map((t) => {
          const { width, crown, detail } = shapeOf(t);
          const px = x;
          x += width * 4.6;
          const bad = getTooth(chart, t).status === 'caries' || t === tooth;
          return (
            <g key={t} transform={`translate(${px} -90) scale(4.6)`}>
              <path d={crown} fill="#F6EFDF" stroke="#C9B892" strokeWidth=".8" />
              <path d={detail} fill="none" stroke="#CDBE9C" strokeWidth="1.2" strokeLinecap="round" />
              {bad && <path d={`M${width / 2} 92 c-6 -5 -2 -11 4 -10 c6 0 7 6 3 9 c-2 3 -5 3 -7 1 Z`} fill="#4A2A1C" />}
            </g>
          );
        })}
      </g>
    </>
  );
}

export function Xray({ image, chart }: { image: Attachment; chart?: TeethChart }) {
  const id = `x${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (image.url) return <img src={image.url} alt={image.title} style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#0A0D0E', display: 'block' }} />;
  return (
    <svg viewBox="0 0 1000 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`${image.title}, ilustracija`} preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block', background: '#0A0D0E' }}>
      <defs>
        <linearGradient id={`${id}-root`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8E9A9C" stopOpacity=".75" /><stop offset="1" stopColor="#C3CDCE" /></linearGradient>
        <linearGradient id={`${id}-crown`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#BFCACB" /><stop offset="1" stopColor="#EDF2F2" /></linearGradient>
        <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="13" /></filter>
        <filter id={`${id}-fine`} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1" /></filter>
        <radialGradient id={`${id}-edge`} cx=".5" cy=".5" r=".72"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".75" /></radialGradient>
      </defs>
      {image.type === 'OPT' && <Panoramic chart={chart} id={id} />}
      {image.type === 'RTG' && <Periapical tooth={image.tooth ?? 16} chart={chart} id={id} />}
      {image.type === 'CBCT' && <Tomography id={id} />}
      {image.type === 'Photo' && <ClinicalPhoto tooth={image.tooth} chart={chart} />}
      <rect width="1000" height="500" fill={`url(#${id}-edge)`} opacity={image.type === 'Photo' ? 0.4 : 1} />
    </svg>
  );
}
