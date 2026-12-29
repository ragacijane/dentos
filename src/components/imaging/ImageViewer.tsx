import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Box, Dialog, IconButton, Slider, Stack, Tooltip, Typography } from '@mui/material';
import { Add, ChevronLeft, ChevronRight, Close, Download, InvertColors, Remove, RestartAlt } from '@mui/icons-material';
import type { Attachment, TeethChart } from '@/types';
import { Xray } from '@/components/imaging/Xray';
import { ATTACHMENT_TYPE } from '@/lib/dental';
import { shortDate } from '@/lib/format';

const INITIAL = { scale: 1, x: 0, y: 0 };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

interface Props {
  images: Attachment[];
  index: number;
  chart?: TeethChart;
  onClose: () => void;
}
/** Pregled snimka preko celog ekrana: pinch-to-zoom, točkić, prevlačenje, kontrast i negativ. */
export function ImageViewer({ images, index: initialIndex, chart, onClose }: Props) {
  const [index, setIndex] = useState(initialIndex);
  const [view, setView] = useState(INITIAL);
  const [contrast, setContrast] = useState(100);
  const [inverted, setInverted] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const image = images[index];

  const zoomBy = (factor: number) =>
    setView((v) => {
      const scale = clamp(v.scale * factor, 1, 8);
      return scale === 1 ? INITIAL : { scale, x: (v.x * scale) / v.scale, y: (v.y * scale) / v.scale };
    });
  const show = (next: number) => {
    setIndex((next + images.length) % images.length);
    setView(INITIAL);
  };

  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };
  const onPointerDown = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onPointerMove = (e: PointerEvent) => {
    const before = pointers.current.get(e.pointerId);
    if (!before) return;
    const point = { x: e.clientX, y: e.clientY };
    if (pointers.current.size === 2) {
      const old = spread();
      pointers.current.set(e.pointerId, point);
      zoomBy(spread() / old);
      return;
    }
    pointers.current.set(e.pointerId, point);
    const box = stage.current!.getBoundingClientRect();
    setView((v) =>
      v.scale === 1
        ? v
        : { ...v, x: clamp(v.x + point.x - before.x, (-box.width * (v.scale - 1)) / 2, (box.width * (v.scale - 1)) / 2), y: clamp(v.y + point.y - before.y, (-box.height * (v.scale - 1)) / 2, (box.height * (v.scale - 1)) / 2) },
    );
  };
  const onPointerEnd = (e: PointerEvent) => pointers.current.delete(e.pointerId);

  const download = () => {
    const save = (href: string, extension: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = `${image.title}.${extension}`;
      a.click();
    };
    if (image.url) return save(image.url, 'jpg');
    const svg = new XMLSerializer().serializeToString(picture.current!.querySelector('svg')!);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 2400;
      canvas.height = 1200;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#0A0D0E';
      ctx.fillRect(0, 0, 2400, 1200);
      ctx.drawImage(img, 0, 0, 2400, 1200);
      save(canvas.toDataURL('image/png'), 'png');
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('width: 100%; height: 100%;', 'width: 2400px; height: 1200px;'))}`;
  };

  return (
    <Dialog fullScreen open onClose={onClose} aria-label={image.title} slotProps={{ paper: { sx: { bgcolor: '#0A0D0E', color: '#fff' } } }}>
      <Stack direction="row" sx={{ p: 1, pl: 2, alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" noWrap>{image.title}</Typography>
          <Typography variant="caption" sx={{ color: '#A9BABC' }}>
            {ATTACHMENT_TYPE[image.type]}, {shortDate(image.uploadedAt)}{image.url ? '' : ' Ilustracija za demo.'}
          </Typography>
        </Box>
        <Tooltip title="Preuzmi"><IconButton color="inherit" onClick={download} aria-label="Preuzmi snimak"><Download /></IconButton></Tooltip>
        <IconButton color="inherit" onClick={onClose} aria-label="Zatvori"><Close /></IconButton>
      </Stack>

      <Box
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onWheel={(e) => zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15)}
        onDoubleClick={() => (view.scale > 1 ? setView(INITIAL) : zoomBy(2.5))}
        sx={{ flex: 1, minHeight: 0, overflow: 'hidden', touchAction: 'none', display: 'grid', placeItems: 'center', cursor: view.scale > 1 ? 'grab' : 'zoom-in' }}
      >
        <Box ref={picture} sx={{ width: 'min(100%, 150vh)', aspectRatio: '2 / 1', pointerEvents: 'none' }} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, filter: `contrast(${contrast}%) invert(${inverted ? 1 : 0})` }}>
          <Xray image={image} chart={chart} />
        </Box>
      </Box>

      <Stack direction="row" sx={{ p: 1, gap: { xs: 0.25, sm: 1 }, alignItems: 'center', justifyContent: 'center' }}>
        {images.length > 1 && <IconButton color="inherit" onClick={() => show(index - 1)} aria-label="Prethodni snimak"><ChevronLeft /></IconButton>}
        <IconButton color="inherit" onClick={() => zoomBy(1 / 1.4)} aria-label="Umanji"><Remove /></IconButton>
        <Typography variant="body2" sx={{ width: 46, textAlign: 'center' }}>{Math.round(view.scale * 100)}%</Typography>
        <IconButton color="inherit" onClick={() => zoomBy(1.4)} aria-label="Uvećaj"><Add /></IconButton>
        <Slider size="small" value={contrast} min={50} max={220} onChange={(_, v) => setContrast(v as number)} aria-label="Kontrast" sx={{ width: { xs: 60, sm: 150 }, mx: 1, color: '#7FD1C4' }} />
        <Tooltip title="Negativ"><IconButton color="inherit" onClick={() => setInverted(!inverted)} aria-label="Negativ" aria-pressed={inverted}><InvertColors /></IconButton></Tooltip>
        <Tooltip title="Vrati prikaz"><IconButton color="inherit" onClick={() => { setView(INITIAL); setContrast(100); setInverted(false); }} aria-label="Vrati prikaz"><RestartAlt /></IconButton></Tooltip>
        {images.length > 1 && <IconButton color="inherit" onClick={() => show(index + 1)} aria-label="Sledeći snimak"><ChevronRight /></IconButton>}
      </Stack>
    </Dialog>
  );
}
