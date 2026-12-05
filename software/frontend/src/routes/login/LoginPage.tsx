import { Alert, Box, Button, Divider, Stack, TextField, Typography } from '@mui/material';
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BorderColorOutlinedIcon from '@mui/icons-material/BorderColorOutlined';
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
  onChangeEmail: () => void;
  onEmailLogin?: () => void;
  onGuest?: () => void;
  onBack?: () => void;
};

export function LoginPage({ step, email, code, busy, notice, error, onEmailChange,
  onCodeChange, onSubmit, onResend, onChangeEmail, onEmailLogin, onGuest, onBack }: LoginPageProps) {
  if (step === 'choose') {
    return (
      <Stack component="section" spacing={2.5}>
        <Typography variant="h4" component="h2">Get started</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <Button fullWidth variant="contained" onClick={onEmailLogin} disabled={busy}
          startIcon={<AlternateEmailIcon />}>
          Log in with email
        </Button>
        <Divider><Typography variant="body2" color="text.secondary">or</Typography></Divider>
        <Button fullWidth variant="outlined" onClick={onGuest} disabled={busy}>
          Use without logging in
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
                {requestingCode ? 'Welcome to Monitor' : 'Check your email'}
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
            fullWidth size="large" startIcon={requestingCode ? <AlternateEmailIcon /> : <ArrowForwardIcon />}
            type="submit" variant="contained">
            {busy ? 'Please wait...' : requestingCode ? 'Send sign-in code' : 'Log in'}
          </Button>
          {!requestingCode && <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Button disabled={busy} onClick={onChangeEmail} size="small" startIcon={<BorderColorOutlinedIcon />}>
              Change email
            </Button>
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
