import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { useState } from 'react';
import type { ReactNode } from 'react';

import type { Forecast } from '../../../lib/api';
import { localDateDisplay } from '../../../lib/dateTime';

type ForecastPanelProps = {
  forecast: Forecast | null;
  loading: boolean;
  action?: (moreButton?: ReactNode) => ReactNode;
  more?: ReactNode;
};

function EstimateMetric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography color="text.secondary" variant="body2" sx={{ mb: 0.5 }}>{label}</Typography>
      <Typography sx={{ color: 'primary.main', fontWeight: 700, fontSize: { xs: '1.25rem', sm: '1.5rem' },
        fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }} variant="h5">
        {value}
      </Typography>
      {note && <Typography color="text.secondary" variant="caption" sx={{ display: 'block', mt: 0.5 }}>{note}</Typography>}
    </Box>
  );
}

export function ForecastPanel({ forecast, loading, action, more }: ForecastPanelProps) {
  const [showMore, setShowMore] = useState(false);
  return (
    <Stack spacing={2}>
    <Box component="section" aria-label="Estimate"
      sx={{ bgcolor: 'primary.light', borderRadius: 3, p: { xs: 2, sm: 3 } }}>
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>Estimate</Typography>
      {loading ? (
        <Box sx={{ display: 'grid', minHeight: 120, placeItems: 'center' }}>
          <CircularProgress aria-label="Loading forecast" color="inherit" size={28} />
        </Box>
      ) : !forecast ? (
        <Alert severity="warning">Estimates unavailable. Retry to load them.</Alert>
      ) : forecast.status === 'not_enough_data' ? (
        <Typography color="text.secondary">Add your first balance to see an estimate.</Typography>
      ) : forecast.status === 'inconsistent_history' ? (
        <Alert severity="warning">Check the recorded balance dates and times. Monitor cannot estimate usage yet.</Alert>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: { xs: 2, sm: 4 },
          '@media (max-width: 359.95px)': { gridTemplateColumns: '1fr' } }}>
          <EstimateMetric label="Balance" value={`${forecast.estimated_balance_kwh} kWh`} />
          <EstimateMetric label="Remaining"
            value={forecast.remaining_days === null ? 'No finite run-out' : `${forecast.remaining_days} days`}
            note={forecast.run_out_at === null
              ? forecast.remaining_days === null ? 'No run-out at observed use' : 'Run-out date exceeds calendar range'
              : `Predicted run-out ${localDateDisplay(forecast.run_out_at)}`} />
        </Box>
      )}
      {action && <Box sx={{ mt: 2.5 }}>{action(more && <Button aria-expanded={showMore}
        onClick={() => setShowMore(current => !current)}
        endIcon={showMore ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
        variant="text">{showMore ? 'Show less' : 'Show more'}</Button>)}</Box>}
    </Box>
    {showMore && more}
    </Stack>
  );
}
