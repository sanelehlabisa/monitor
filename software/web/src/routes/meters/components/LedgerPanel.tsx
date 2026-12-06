import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import BeenhereOutlinedIcon from '@mui/icons-material/BeenhereOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import CollectionsOutlinedIcon from '@mui/icons-material/CollectionsOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';

import type { BalanceEntry } from '../../../lib/api';
import { localDateTimeDisplay, localDateTimeInputValue, utcDateTimeValue } from '../../../lib/dateTime';
import { scanMeterPhoto } from '../../../lib/photoScan';
import { suggestedPhotoTime } from '../../guest/photoBalance';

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
  const [scanning, setScanning] = useState(false);
  const [photoPreview, setPhotoPreview] = useState('');
  const [scanNotice, setScanNotice] = useState('');
  const balanceInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  function beginRecord() {
    setKwh('');
    setOccurredAt(localDateTimeInputValue());
    setPhotoPreview('');
    setScanNotice('');
    setFormOpen(true);
  }

  async function scanPhoto(file: File) {
    if (scanning) return;
    if (!file.type.startsWith('image/') || file.size > 12 * 1024 * 1024) {
      setScanNotice('Choose an image smaller than 12 MB, or enter the kWh manually.');
      return;
    }
    setScanning(true);
    setScanNotice('');
    try {
      setPhotoPreview(URL.createObjectURL(file));
      setOccurredAt(suggestedPhotoTime());
      setKwh('');
      const reading = await scanMeterPhoto(file);
      if (reading === null) {
        setScanNotice('No clear balance found. Enter the kWh manually or try another photo.');
      } else {
        setKwh(reading);
      }
    } catch (error) {
      setScanNotice(error instanceof Error ? error.message : 'Photo scan failed. Enter the kWh manually or try again.');
    } finally {
      setScanning(false);
    }
  }

  function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void scanPhoto(file);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onCreateBalance(kwh, utcDateTimeValue(occurredAt))) {
      setKwh('');
      setPhotoPreview('');
      setScanNotice('');
      setFormOpen(false);
    }
  }

  if (loading) return null;

  return (
    <Stack spacing={1.5}>
      {!formOpen && <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        {leadingAction || <Box />}
        <Button aria-expanded={false} color="secondary" disabled={busy} onClick={beginRecord}
          startIcon={<AddIcon />} variant="contained">Add Balance</Button>
      </Stack>}
      {formOpen && <Box aria-label="Add balance" component="form" onSubmit={handleCreate}
        sx={{ width: '100%', maxWidth: 440, ml: 'auto' }}>
        <Stack spacing={1.5}>
          <input accept="image/*" aria-label="Take meter photo" capture="environment" onChange={handlePhoto}
            ref={cameraInput} style={{ display: 'none' }} type="file" />
          <input accept="image/*" aria-label="Choose meter photo" onChange={handlePhoto}
            ref={photoInput} style={{ display: 'none' }} type="file" />
          {scanning ? <Box aria-label="Reading photo" role="status" sx={{ display: 'grid', minHeight: 72, placeItems: 'center' }}>
            <CircularProgress color="secondary" size={30} />
          </Box> : <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Button disabled={busy} onClick={() => cameraInput.current?.click()}
              startIcon={<CameraAltOutlinedIcon />} type="button" variant="outlined">Take Photo</Button>
            <Button disabled={busy} onClick={() => photoInput.current?.click()}
              startIcon={<CollectionsOutlinedIcon />} type="button" variant="outlined">Choose Photo</Button>
          </Stack>}
          {photoPreview && <Box alt="Selected meter photo" component="img" src={photoPreview}
            sx={{ alignSelf: 'flex-start', borderRadius: 1, maxHeight: 160, maxWidth: '100%', objectFit: 'contain' }} />}
          {scanNotice && <Alert severity="warning">{scanNotice}</Alert>}
          <TextField autoFocus disabled={busy || scanning} fullWidth inputRef={balanceInput} label="Remaining balance (kWh)"
            onChange={event => { setKwh(event.target.value); setScanNotice(''); }} required
            slotProps={{ htmlInput: { inputMode: 'decimal', min: '0', step: '0.001' } }}
            type="number" value={kwh} />
          <TextField disabled={busy || scanning} fullWidth label="Observed at"
            onChange={event => setOccurredAt(event.target.value)} required
            slotProps={{ inputLabel: { shrink: true } }} type="datetime-local" value={occurredAt} />
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
            <Button disabled={busy || scanning} onClick={() => { setFormOpen(false); setPhotoPreview(''); setScanNotice(''); }}
              color="error" fullWidth startIcon={<DeleteOutlinedIcon />} type="button" variant="contained">Discard</Button>
            <Button color="success" disabled={busy || scanning || !kwh} fullWidth startIcon={<SaveOutlinedIcon />} type="submit" variant="contained">
              {busy ? 'Saving…' : 'Save'}
            </Button>
          </Box>
        </Stack>
      </Box>}
      {formOpen && leadingAction}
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
