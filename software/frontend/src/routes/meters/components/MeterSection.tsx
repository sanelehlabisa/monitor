import { Alert, Box, Stack } from '@mui/material';
import type { ReactNode } from 'react';

type MeterSectionProps = {
  error: string;
  children?: ReactNode;
};

export function MeterSection({ error, children }: MeterSectionProps) {
  return (
    <Box component="section" sx={{ py: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        {children}
      </Stack>
    </Box>
  );
}
