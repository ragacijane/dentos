import { useState } from 'react';
import { Box, ButtonBase, Chip, Stack, Typography } from '@mui/material';
import { ImageOutlined } from '@mui/icons-material';
import type { AttachmentType } from '@/types';
import { EmptyState } from '@/components/common/ui';
import { Xray } from '@/components/imaging/Xray';
import { ATTACHMENT_TYPE } from '@/lib/dental';
import { shortDate } from '@/lib/format';
import { useDialogs } from '@/store/dialogs';
import { useSession } from '@/store/DemoStore';

export function ImageGallery({ patientId }: { patientId: string }) {
  const { state } = useSession();
  const { open } = useDialogs();
  const [filter, setFilter] = useState<AttachmentType | 'all'>('all');
  const all = state.exams.filter((e) => e.patientId === patientId).flatMap((e) => e.attachments);
  const images = all.filter((i) => filter === 'all' || i.type === filter);
  const types = [...new Set(all.map((i) => i.type))];

  if (!all.length) return <EmptyState icon={<ImageOutlined />} title="Još nema snimaka" text="Snimci se dodaju uz pregled i pojavljuju se ovde." />;
  return (
    <Stack sx={{ gap: 2 }}>
      {types.length > 1 && (
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          <Chip label="Svi" onClick={() => setFilter('all')} color={filter === 'all' ? 'primary' : 'default'} />
          {types.map((t) => <Chip key={t} label={ATTACHMENT_TYPE[t]} onClick={() => setFilter(t)} color={filter === t ? 'primary' : 'default'} />)}
        </Stack>
      )}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' } }}>
        {images.map((image, index) => (
          <ButtonBase key={image.id} onClick={() => open({ type: 'images', patientId, images, index })} sx={{ display: 'block', textAlign: 'left', borderRadius: 2.5, overflow: 'hidden', bgcolor: 'background.paper', border: 1, borderColor: 'divider', '&:hover': { borderColor: 'primary.main' }, '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
            <Box sx={{ aspectRatio: '2 / 1' }}><Xray image={image} chart={state.teeth[patientId]} /></Box>
            <Box sx={{ p: 1.5 }}>
              <Typography variant="subtitle2">{image.title}</Typography>
              <Typography variant="caption" color="text.secondary">{ATTACHMENT_TYPE[image.type]}, {shortDate(image.uploadedAt)}</Typography>
            </Box>
          </ButtonBase>
        ))}
      </Box>
    </Stack>
  );
}
