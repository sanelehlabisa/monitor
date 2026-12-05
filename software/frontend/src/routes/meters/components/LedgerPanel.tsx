import {
  Alert, Box, Button, CircularProgress, Stack, TextField, Typography,
} from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import BackspaceOutlinedIcon from '@mui/icons-material/BackspaceOutlined';
import BeenhereOutlinedIcon from '@mui/icons-material/BeenhereOutlined';
import BorderColorOutlinedIcon from '@mui/icons-material/BorderColorOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import type { BalanceEntry } from '../../../lib/api';
import { localDateTimeDisplay, localDateTimeInputValue, utcDateTimeValue } from '../../../lib/dateTime';

type LedgerPanelProps = {
  balances: BalanceEntry[];
  loading: boolean;
  busy: boolean;
  error: string;
  onCreateBalance: (kwh: string, occurredAt: string) => Promise<boolean>;
  onUpdate: (entry: BalanceEntry, kwh: string, occurredAt: string) => Promise<boolean>;
  onDelete: (entry: BalanceEntry) => Promise<boolean>;
};

export function LedgerPanel({ balances, loading, busy, error, onCreateBalance, onUpdate, onDelete }: LedgerPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [kwh, setKwh] = useState('');
  const [occurredAt, setOccurredAt] = useState(localDateTimeInputValue);
  const balanceInput = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState<BalanceEntry | null>(null);
  const [editKwh, setEditKwh] = useState('');
  const [editOccurredAt, setEditOccurredAt] = useState('');
  const history = useMemo(() => [...balances].sort((left, right) =>
    right.occurred_at.localeCompare(left.occurred_at) || right.id.localeCompare(left.id)), [balances]);

  function beginRecord() {
    if (formOpen) {
      balanceInput.current?.focus();
      return;
    }
    setEditing(null);
    setKwh('');
    setOccurredAt(localDateTimeInputValue());
    setFormOpen(true);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await onCreateBalance(kwh, utcDateTimeValue(occurredAt));
    if (saved) {
      setKwh('');
      setFormOpen(false);
    }
  }

  function beginEdit(entry: BalanceEntry) {
    setFormOpen(false);
    setEditing(entry);
    setEditKwh(entry.balance_kwh);
    setEditOccurredAt(localDateTimeInputValue(new Date(entry.occurred_at)));
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing && await onUpdate(editing, editKwh, utcDateTimeValue(editOccurredAt))) setEditing(null);
  }

  async function handleDelete(entry: BalanceEntry) {
    if (window.confirm('Delete this actual balance?') && await onDelete(entry)) {
      if (editing?.id === entry.id) setEditing(null);
    }
  }

  if (loading) return (
    <Box sx={{ display: 'grid', minHeight: 160, placeItems: 'center' }}>
      <CircularProgress aria-label="Loading meter history" color="inherit" size={28} />
    </Box>
  );

  return (
    <Stack spacing={2.5}>
      <Button aria-expanded={formOpen} disabled={busy} onClick={beginRecord}
        size="medium" startIcon={<AccountBalanceWalletOutlinedIcon />}
        sx={{ alignSelf: 'flex-start', minHeight: 44, px: 2 }} variant="contained">
        Record balance
      </Button>

      {formOpen && <Box aria-label="Record balance" component="form" onSubmit={handleCreate}
        sx={{ width: '100%', maxWidth: 440 }}>
        <Stack spacing={1.5}>
          <TextField autoFocus disabled={busy} fullWidth inputRef={balanceInput} label="Remaining balance (kWh)"
            onChange={event => setKwh(event.target.value)} required
            slotProps={{ htmlInput: { inputMode: 'decimal', min: '0', step: '0.001' } }}
            type="number" value={kwh} />
          <TextField disabled={busy} fullWidth label="Observed at"
            onChange={event => setOccurredAt(event.target.value)} required
            slotProps={{ inputLabel: { shrink: true } }} type="datetime-local" value={occurredAt} />
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button disabled={busy} onClick={() => setFormOpen(false)} startIcon={<CloseIcon />} type="button">Cancel</Button>
            <Button disabled={busy || !kwh} startIcon={<BeenhereOutlinedIcon />} type="submit" variant="contained">
              {busy ? 'Saving…' : 'Save balance'}
            </Button>
          </Stack>
        </Stack>
      </Box>}

      {error && <Alert severity="error">{error}</Alert>}

      <Box component="details" sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 2 }}>
        <Typography component="summary" sx={{ cursor: 'pointer', fontWeight: 700 }}>History</Typography>
        {editing && <Box component="form" onSubmit={handleUpdate}
          sx={{ bgcolor: 'background.default', borderRadius: 2, p: 2 }}>
          <Stack spacing={1.5}>
            <Typography sx={{ fontWeight: 700 }}>Edit actual balance</Typography>
            <TextField disabled={busy} label="kWh" onChange={event => setEditKwh(event.target.value)} required
              slotProps={{ htmlInput: { inputMode: 'decimal', min: '0', step: '0.001' } }}
              type="number" value={editKwh} />
            <TextField disabled={busy} label="Date and time" onChange={event => setEditOccurredAt(event.target.value)}
              required slotProps={{ inputLabel: { shrink: true } }} type="datetime-local" value={editOccurredAt} />
            <Stack direction="row" spacing={1}>
              <Button disabled={busy} startIcon={<BeenhereOutlinedIcon />} type="submit" variant="contained">Save correction</Button>
              <Button disabled={busy} onClick={() => setEditing(null)} startIcon={<CloseIcon />} type="button">Cancel</Button>
            </Stack>
          </Stack>
        </Box>}
        <Box sx={{ mt: 1.5 }}>
          {history.length === 0 ? <Typography color="text.secondary" variant="body2">No balance records yet.</Typography>
            : <Stack spacing={1}>
              {history.map(entry => <Box key={entry.id} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 1.75 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>Actual balance</Typography>
                    <Typography>{entry.balance_kwh} kWh</Typography>
                    <Typography color="text.secondary" variant="caption">{localDateTimeDisplay(entry.occurred_at)}</Typography>
                  </Box>
                  <Stack sx={{ alignItems: 'flex-end' }}>
                    <Button disabled={busy} onClick={() => beginEdit(entry)} size="small" startIcon={<BorderColorOutlinedIcon />}>Edit</Button>
                    <Button color="error" disabled={busy} onClick={() => handleDelete(entry)} size="small"
                      startIcon={<BackspaceOutlinedIcon />}>Delete</Button>
                  </Stack>
                </Stack>
              </Box>)}
            </Stack>}
        </Box>
      </Box>
    </Stack>
  );
}
