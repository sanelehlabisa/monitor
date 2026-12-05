import { Alert, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

import type { Meter } from '../../lib/api';

type MeterDetailsPageProps = {
  selectedMeter: Meter;
  selectedContent: ReactNode;
  error: string;
};

export function MeterDetailsPage({ selectedMeter, selectedContent, error }: MeterDetailsPageProps) {
  return (
    <Stack spacing={2.5}>
      <Typography component="h1" variant="h4" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        Meter: {selectedMeter.name}
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {selectedContent}
    </Stack>
  );
}
