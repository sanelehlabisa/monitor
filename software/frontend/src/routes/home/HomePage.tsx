import { Box, Stack, Typography } from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import BeenhereOutlinedIcon from '@mui/icons-material/BeenhereOutlined';
import type { ReactNode } from 'react';

const benefits = [
  { title: 'See what you have left', detail: 'Estimate your current electricity balance.', icon: AccountBalanceWalletOutlinedIcon },
  { title: 'Know how long it may last', detail: 'See estimated days and a run-out date.', icon: BoltOutlinedIcon },
  { title: 'Keep a simple history', detail: 'Save dated balance readings as you go.', icon: BeenhereOutlinedIcon },
];

function MeterIllustration() {
  return (
    <Box component="svg" viewBox="0 0 560 250" role="img"
      aria-label="Illustration of a prepaid meter and remaining electricity"
      sx={{ display: 'block', width: '100%', maxWidth: 560, mt: 3 }}>
      <rect x="12" y="12" width="536" height="226" rx="28" fill="#ffffff" opacity="0.72" />
      <path d="M240 126h54" stroke="#8bbbd6" strokeWidth="5" strokeLinecap="round" strokeDasharray="8 11" />
      <rect x="48" y="35" width="192" height="180" rx="22" fill="#ffffff" stroke="#005aae" strokeWidth="4" />
      <rect x="70" y="59" width="148" height="88" rx="12" fill="#e2f0ff" />
      <path d="m148 70-30 40h22l-10 29 38-45h-23l12-24z" fill="#007782" />
      <text x="144" y="183" fill="#005aae" fontSize="18" fontFamily="Arial, sans-serif" fontWeight="700" textAnchor="middle">kWh</text>
      <circle cx="370" cy="124" r="64" fill="#e7f6f5" stroke="#007782" strokeWidth="4" />
      <path d="M370 82v42l27 18" fill="none" stroke="#007782" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="370" cy="124" r="5" fill="#007782" />
      <path d="M454 79h44M454 112h33M454 145h20" stroke="#8bbbd6" strokeWidth="7" strokeLinecap="round" />
    </Box>
  );
}

export function HomePage({ entry }: { entry: ReactNode }) {
  return (
    <Stack component="section" spacing={3} sx={{ py: { xs: 1, sm: 2 } }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.25fr) minmax(320px, 0.75fr)' },
        gap: { xs: 2.5, md: 3 }, alignItems: 'center' }}>
        <Box sx={{ p: { xs: 2.5, sm: 3.5, md: 4 }, bgcolor: 'primary.light', borderRadius: 3,
          background: 'linear-gradient(145deg, #e2f0ff 0%, #eff8fc 62%, #e7f6f5 100%)' }}>
          <Typography color="secondary.main" variant="body2" sx={{ fontWeight: 700, mb: 1 }}>
            Prepaid electricity planning
          </Typography>
          <Typography component="h1" sx={{ fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2.25rem' },
            lineHeight: 1.2, letterSpacing: '-0.025em', maxWidth: 520 }}>
            When will your electricity run out?
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 500 }}>
            Record your meter balance. Monitor estimates what is left and how long it may last.
          </Typography>
          <MeterIllustration />
          <Box component="ul" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5,
            listStyle: 'none', p: 0, mt: 2, mb: 0 }}>
            {benefits.map(({ title, detail, icon: Icon }) => (
              <Stack component="li" key={title} direction="row" spacing={1}
                sx={{ flex: '1 1 150px', minWidth: 0, alignItems: 'flex-start' }}>
                <Box sx={{ display: 'grid', placeItems: 'center', width: 32, height: 32, flexShrink: 0,
                  borderRadius: 1.5, bgcolor: 'secondary.light', color: 'secondary.main' }}>
                  <Icon fontSize="small" />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography component="h2" variant="body2" sx={{ fontWeight: 700 }}>{title}</Typography>
                  <Typography color="text.secondary" variant="body2">{detail}</Typography>
                </Box>
              </Stack>
            ))}
          </Box>
        </Box>
        <Box sx={{ width: '100%', maxWidth: 430, mx: 'auto', p: { xs: 2.5, sm: 3 },
          bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          {entry}
        </Box>
      </Box>
    </Stack>
  );
}
