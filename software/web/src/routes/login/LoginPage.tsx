import { Alert, Box, Button, Divider, Stack, TextField, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CachedIcon from '@mui/icons-material/Cached';
import type { FormEvent } from 'react';

export type LoginStep = 'choose' | 'email' | 'code';

type LoginPageProps = {
  step: LoginStep;
  email: string;
  code: string;
  busy: boolean;
  notice: string;
  error: string;
  onEmailChange: (value: string) => void;
  onCodeChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onResend: () => void;
  onEmailLogin?: () => void;
  onGuest?: () => void;
  onBack?: () => void;
};

export function LoginPage({ step, email, code, busy, notice, error, onEmailChange,
  onCodeChange, onSubmit, onResend, onEmailLogin, onGuest, onBack }: LoginPageProps) {
  if (step === 'choose') {
    return (
      <Stack component="section" spacing={2}>
        <Typography variant="h4" component="h2">Get started</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <Button variant="contained" onClick={onEmailLogin} disabled={busy}
          sx={{ alignSelf: 'center', width: '100%', maxWidth: 240 }}>
          Log In
        </Button>
        <Divider><Typography variant="body2" color="text.secondary">or without email</Typography></Divider>
        <Button aria-label="Open Monitor without email" color="secondary" variant="contained"
          onClick={onGuest} disabled={busy} sx={{ alignSelf: 'center', width: '100%', maxWidth: 240 }}>
          Open
        </Button>
      </Stack>
    );
  }

  const requestingCode = step === 'email';

  return (
    <Box component="section">
      <Box sx={{ py: 1 }}>
        <Box component="form" onSubmit={onSubmit}>
          <Stack spacing={2.5}>
            {onBack && <Button disabled={busy} onClick={onBack} size="small"
              startIcon={<ArrowBackIcon />} sx={{ alignSelf: 'flex-start' }}>Back</Button>}
            <Box>
              <Typography variant="h4" component="h2" gutterBottom>
                {requestingCode ? 'Log In' : 'Check your email'}
              </Typography>
              {!requestingCode && <Typography color="text.secondary">
                Enter the six-digit code sent to {email}.
              </Typography>}
            </Box>
          {notice && <Alert severity="success">{notice}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          {requestingCode ? (
            <TextField autoComplete="email" autoFocus disabled={busy} fullWidth label="Email address"
              onChange={(event) => onEmailChange(event.target.value)} required type="email" value={email} />
          ) : (
            <TextField autoComplete="one-time-code" autoFocus disabled={busy} fullWidth label="Six-digit code"
              onChange={(event) => onCodeChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
              required slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }} value={code} />
          )}
          <Button disabled={busy || (requestingCode ? !email.trim() : code.length !== 6)}
            sx={{ alignSelf: 'flex-end', minWidth: 120 }} type="submit" variant="contained">
            {busy ? 'Please wait...' : requestingCode ? 'Next' : 'Log In'}
          </Button>
          {!requestingCode && <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
            <Button disabled={busy} onClick={onResend} size="small" startIcon={<CachedIcon />}>
              Resend code
            </Button>
          </Stack>}
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
