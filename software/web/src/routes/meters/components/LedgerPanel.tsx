import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import BeenhereOutlinedIcon from '@mui/icons-material/BeenhereOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import type { BalanceEntry } from '../../../lib/api';
import { localDateTimeDisplay, localDateTimeInputValue, utcDateTimeValue } from '../../../lib/dateTime';

type LedgerPanelProps = {
  loading: boolean;
  busy: boolean;
  error: string;
  onCreateBalance: (kwh: string, occurredAt: string) => Promise<boolean>;
  leadingAction?: ReactNode;
};

export function LedgerPanel({ loading, busy, error, onCreateBalance, leadingAction }: LedgerPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [kwh, setKwh] = useState('');
  const [occurredAt, setOccurredAt] = useState(localDateTimeInputValue);
  const balanceInput = useRef<HTMLInputElement>(null);

  function beginRecord() {
    if (formOpen) {
      balanceInput.current?.focus();
      return;
    }
    setKwh('');
    setOccurredAt(localDateTimeInputValue());
    setFormOpen(true);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onCreateBalance(kwh, utcDateTimeValue(occurredAt))) {
      setKwh('');
      setFormOpen(false);
    }
  }

  if (loading) return null;

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        {leadingAction || <Box />}
        <Button aria-expanded={formOpen} color="secondary" disabled={busy} onClick={beginRecord}
          startIcon={<AddIcon />} variant="contained">Add Balance</Button>
      </Stack>
      {formOpen && <Box aria-label="Add balance" component="form" onSubmit={handleCreate}
        sx={{ width: '100%', maxWidth: 440, ml: 'auto' }}>
        <Stack spacing={1.5}>
          <TextField autoFocus disabled={busy} fullWidth inputRef={balanceInput} label="Remaining balance (kWh)"
            onChange={event => setKwh(event.target.value)} required
            slotProps={{ htmlInput: { inputMode: 'decimal', min: '0', step: '0.001' } }}
            type="number" value={kwh} />
          <TextField disabled={busy} fullWidth label="Observed at"
            onChange={event => setOccurredAt(event.target.value)} required
            slotProps={{ inputLabel: { shrink: true } }} type="datetime-local" value={occurredAt} />
          <Stack direction="row" sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1 }}>
            <Button disabled={busy} onClick={() => setFormOpen(false)} startIcon={<CloseIcon />} type="button" variant="outlined">Cancel</Button>
            <Button color="secondary" disabled={busy || !kwh} startIcon={<BeenhereOutlinedIcon />} type="submit" variant="contained">
              {busy ? 'Saving…' : 'Save balance'}
            </Button>
          </Stack>
        </Stack>
      </Box>}
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  );
}

type BalanceHistoryProps = {
  balances: BalanceEntry[];
  loading: boolean;
  busy: boolean;
  onUpdate: (entry: BalanceEntry, kwh: string, occurredAt: string) => Promise<boolean>;
  onDelete: (entry: BalanceEntry) => Promise<boolean>;
};

export function BalanceHistory({ balances, loading, busy, onUpdate, onDelete }: BalanceHistoryProps) {
  const [editing, setEditing] = useState<BalanceEntry | null>(null);
  const [editKwh, setEditKwh] = useState('');
  const [editOccurredAt, setEditOccurredAt] = useState('');
  const history = useMemo(() => [...balances].sort((left, right) =>
    right.occurred_at.localeCompare(left.occurred_at) || right.id.localeCompare(left.id)), [balances]);

  function beginEdit(entry: BalanceEntry) {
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

  if (loading) return null;

  return (
    <Box component="section" aria-label="History" sx={{ bgcolor: 'background.default', borderRadius: 2, p: 2 }}>
      <Typography component="h3" variant="h6" sx={{ mb: 1.5 }}>History</Typography>
      {editing && <Box component="form" onSubmit={handleUpdate} sx={{ bgcolor: 'secondary.light', borderRadius: 2, p: 2, mt: 1.5 }}>
        <Stack spacing={1.5}>
          <Typography sx={{ fontWeight: 700 }}>Edit actual balance</Typography>
          <TextField disabled={busy} label="kWh" onChange={event => setEditKwh(event.target.value)} required
            slotProps={{ htmlInput: { inputMode: 'decimal', min: '0', step: '0.001' } }} type="number" value={editKwh} />
          <TextField disabled={busy} label="Date and time" onChange={event => setEditOccurredAt(event.target.value)}
            required slotProps={{ inputLabel: { shrink: true } }} type="datetime-local" value={editOccurredAt} />
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Button color="secondary" disabled={busy} startIcon={<BeenhereOutlinedIcon />} type="submit" variant="contained">Save</Button>
            <Button disabled={busy} onClick={() => setEditing(null)} startIcon={<CloseIcon />} type="button" variant="outlined">Cancel</Button>
          </Stack>
        </Stack>
      </Box>}
      <Box sx={{ mt: 1.5 }}>
        {history.length === 0 ? <Typography color="text.secondary" variant="body2">No balance records yet.</Typography>
          : <Stack component="ol" spacing={1} sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {history.map((entry, index) => <Box component="li" key={entry.id} sx={{ bgcolor: '#f3f8fc', borderRadius: 2, p: 1.75 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Typography component="span" color="text.secondary" sx={{ minWidth: 28, fontVariantNumeric: 'tabular-nums' }}>{index + 1}.</Typography>
                <Box sx={{ minWidth: 0, flex: '1 1 160px' }}>
                  <Typography sx={{ fontWeight: 700 }}>Actual balance</Typography>
                  <Typography>{entry.balance_kwh} kWh</Typography>
                  <Typography color="text.secondary" variant="caption">{localDateTimeDisplay(entry.occurred_at)}</Typography>
                </Box>
                <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                  <Button disabled={busy} onClick={() => beginEdit(entry)} size="small" startIcon={<EditOutlinedIcon />}
                    variant="contained" sx={{ bgcolor: '#52616b', color: '#fff', '&:hover': { bgcolor: '#394955' } }}>Edit</Button>
                  <Button color="error" disabled={busy} onClick={() => handleDelete(entry)} size="small"
                    startIcon={<DeleteOutlinedIcon />} variant="contained">Delete</Button>
                </Stack>
              </Stack>
            </Box>)}
          </Stack>}
      </Box>
    </Box>
  );
}
