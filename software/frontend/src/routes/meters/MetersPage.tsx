import {
  Alert,
  Box,
  Button,
  CircularProgress,
  SvgIcon,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';

import type { Meter } from '../../lib/api';

function ViewIcon() {
  return <SvgIcon><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" /></SvgIcon>;
}

type MetersPageProps = {
  meters: Meter[];
  isAdmin: boolean;
  loading: boolean;
  busy: boolean;
  error: string;
  name: string;
  search: string;
  searchControl?: ReactNode;
  onNameChange: (name: string) => void;
  onCreate: (event: FormEvent<HTMLFormElement>) => void | Promise<boolean>;
  onRename: (meter: Meter, name: string) => Promise<boolean>;
  onDelete: (meter: Meter) => void;
  onSelect: (meter: Meter) => void;
  onRetry?: () => void;
};

export function MetersPage({
  meters,
  isAdmin,
  loading,
  busy,
  error,
  name,
  search,
  searchControl,
  onNameChange,
  onCreate,
  onRename,
  onDelete,
  onSelect,
  onRetry,
}: MetersPageProps) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rowName, setRowName] = useState('');
  function startEditing(meter: Meter) {
    setEditingId(meter.id);
    setRowName(meter.name);
  }
  async function saveName(event: FormEvent<HTMLFormElement>, meter: Meter) {
    event.preventDefault();
    if (await onRename(meter, rowName)) setEditingId(null);
  }
  const emptyTitle = isAdmin ? 'No meters in the system yet' : 'No meters yet';

  return (
    <Stack spacing={2.5}>
      <Stack spacing={1} aria-label="Meter list">
        <Stack component="header" direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Typography component="h1" variant="h4">Meters</Typography>
          {!adding && <Button color="secondary" disabled={busy || loading} onClick={() => setAdding(true)}
            startIcon={<AddIcon />} variant="contained">Add Meter</Button>}
        </Stack>
        {searchControl}
        {adding && <Box component="form" onSubmit={async (event) => { if (await onCreate(event)) setAdding(false); }}
          sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1, alignItems: 'center', py: 1 }}>
          <TextField autoFocus disabled={busy || loading} label="Meter name" placeholder="Home" required value={name}
            onChange={(event) => onNameChange(event.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }}
            sx={{ flex: '1 1 180px', minWidth: 0 }} />
          <Button color="secondary" disabled={busy || loading || !name.trim()} startIcon={<AddIcon />}
            type="submit" variant="contained">Add Meter</Button>
          <Button disabled={busy || loading} onClick={() => setAdding(false)} startIcon={<CloseIcon />}
            type="button" variant="outlined">Cancel</Button>
        </Box>}
      {error && <Alert severity="error" action={onRetry && <Button disabled={busy || loading} onClick={onRetry} size="small" startIcon={<RefreshIcon />}>Retry</Button>}>{error}</Alert>}
      {loading ? (
        <Box sx={{ display: 'grid', minHeight: 140, placeItems: 'center' }}>
          <CircularProgress aria-label="Loading meters" color="inherit" size={28} />
        </Box>
      ) : meters.length === 0 ? (
        <Box
          sx={{
            bgcolor: 'background.default',
            borderRadius: '12px',
            p: 3,
            textAlign: 'center',
          }}
        >
          <Typography sx={{ fontWeight: 700 }}>
            {search.trim() ? 'No meters match this search' : emptyTitle}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }} variant="body2">
            Add a simple name such as Home or Shop. No meter number or hardware is
            required.
          </Typography>
        </Box>
      ) : (
        <Stack component="ol" spacing={1} sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {meters.map((meter, index) => (
            <Box component="li" key={meter.id}
              sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, minWidth: 0,
                bgcolor: '#f3f8fc', borderRadius: 2, p: 1.25 }}>
              <Typography component="span" color="text.secondary" sx={{ minWidth: 28, fontVariantNumeric: 'tabular-nums' }}>{index + 1}.</Typography>
              {editingId === meter.id ? (
                <Box component="form" onSubmit={(event) => void saveName(event, meter)}
                  onKeyDown={(event) => { if (event.key === 'Escape' && !busy) setEditingId(null); }}
                  sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', flex: 1, minWidth: 0, gap: 0.5 }}>
                  <TextField autoFocus disabled={busy} required size="small" value={rowName}
                    onChange={(event) => setRowName(event.target.value)}
                    slotProps={{ htmlInput: { maxLength: 80, 'aria-label': `Rename ${meter.name}` } }}
                    sx={{ flex: '1 1 140px', minWidth: 0 }} />
                  <Button color="secondary" startIcon={<SaveOutlinedIcon />} type="submit" variant="contained"
                    disabled={busy || !rowName.trim() || rowName === meter.name}>Save</Button>
                  <Button disabled={busy} onClick={() => setEditingId(null)} startIcon={<CloseIcon />}
                    type="button" variant="outlined">Cancel</Button>
                </Box>
              ) : <>
                <Box sx={{ flex: '1 1 140px', minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                  {meter.name}
                  </Typography>
                  {isAdmin && (
                    <Typography color="text.secondary" variant="caption" sx={{ overflowWrap: 'anywhere' }}>
                      Created by: {meter.owner_email}
                    </Typography>
                  )}
                </Box>
                <Stack direction="row" sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: 0.5, ml: 'auto' }}>
                  <Button aria-label={`View ${meter.name}`} disabled={busy || loading} onClick={() => onSelect(meter)}
                    size="small" startIcon={<ViewIcon />} variant="contained">View</Button>
                  <Button aria-label={`Edit ${meter.name}`} disabled={busy || loading} onClick={() => startEditing(meter)}
                    size="small" startIcon={<EditOutlinedIcon />} variant="contained"
                    sx={{ bgcolor: '#52616b', color: '#fff', '&:hover': { bgcolor: '#394955' } }}>Edit</Button>
                  <Button aria-label={`Delete ${meter.name}`} color="error" disabled={busy || loading} onClick={() => onDelete(meter)}
                    size="small" startIcon={<DeleteOutlinedIcon />} variant="contained">Delete</Button>
                </Stack>
              </>}
            </Box>
          ))}
        </Stack>
      )}
      </Stack>
    </Stack>
  );
}
