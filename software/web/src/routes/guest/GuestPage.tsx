import { Alert, Button, Stack, Typography } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import CircleNotificationsOutlinedIcon from '@mui/icons-material/CircleNotificationsOutlined';
import { useEffect, useRef, useState } from 'react';
import { isNativeApp } from '../../lib/mobile';
import { MeterDetailsPage } from '../meters/MeterDetailsPage';
import { ForecastPanel } from '../meters/components/ForecastPanel';
import { BalanceHistory, LedgerPanel } from '../meters/components/LedgerPanel';
import { forecastLocally } from './forecast';
import { emptyGuestMeter, GUEST_KEY, loadGuestMeter, recordGuestBalance, saveGuestMeter } from './localMeter';
import type { GuestMeter } from './localMeter';
import { disableReminders, enableReminders, refreshReminders, remindersEnabled } from './reminders';

/** Local-only workspace; authenticated pages continue using the existing API. */
export function GuestPage() {
  const native = isNativeApp();
  const [initial] = useState(loadGuestMeter);
  const [data, setData] = useState(initial.data);
  const [warning, setWarning] = useState(initial.warning);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [remindersOn, setRemindersOn] = useState(() => native && remindersEnabled());
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderError, setReminderError] = useState('');
  const [reminderRefresh, setReminderRefresh] = useState(0);
  const raw = useRef(initial.raw);
  const protectedData = useRef(initial.protected);

  useEffect(() => {
    const refresh = () => { setNow(new Date()); if (native) setReminderRefresh(value => value + 1); };
    const changed = (event: StorageEvent) => {
      if (event.key !== GUEST_KEY && event.key !== null) return;
      protectedData.current = true;
      setWarning('Records changed in another tab. Current edits stay in this tab; reload before saving.');
    };
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('storage', changed);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('storage', changed);
    };
  }, [native]);

  useEffect(() => {
    if (!native) return;
    let active = true;
    void refreshReminders(data.balances, remindersOn && !warning).then(() => {
      if (active && remindersOn) setReminderError(warning ? 'Reminders paused until readings are saved.' : '');
    }).catch(() => {
      if (!active || !remindersOn) return;
      setReminderError('Reminders could not be scheduled. Enable them again to retry.');
      try { localStorage.removeItem('monitor.reminders.v1'); } catch { /* Keep local readings untouched. */ }
      setRemindersOn(false);
    });
    return () => { active = false; };
  }, [native, data.balances, remindersOn, reminderRefresh, warning]);

  async function toggleReminders(): Promise<void> {
    setReminderBusy(true);
    setReminderError('');
    try {
      if (remindersOn) {
        await disableReminders();
        setRemindersOn(false);
      } else if (await enableReminders()) {
        setRemindersOn(true);
      } else {
        setReminderError('Allow notifications on this phone to turn on reminders.');
      }
    } catch {
      setReminderError('Reminders could not be changed. Try again.');
    } finally {
      setReminderBusy(false);
    }
  }

  function persist(next: GuestMeter): void {
    if (protectedData.current) return;
    try {
      raw.current = saveGuestMeter(next, raw.current);
      setWarning('');
    } catch (failure) {
      if (failure instanceof Error && failure.message.includes('another tab')) protectedData.current = true;
      setWarning(failure instanceof Error && failure.message.includes('another tab')
        ? failure.message : 'Not saved to this browser. Changes remain only in this tab. Try saving again or free browser storage.');
    }
  }

  async function change(update: () => GuestMeter): Promise<boolean> {
    try {
      const next = update();
      setData(next);
      setError('');
      setNow(new Date());
      persist(next);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'That change could not be completed.');
      return false;
    }
  }

  async function clear(): Promise<void> {
    if (!window.confirm('Clear all meter records saved in this browser, including any unreadable data?')) return;
    if (native && remindersOn) {
      try {
        await disableReminders();
        setRemindersOn(false);
      } catch {
        setWarning('Phone reminders could not be cancelled. Try again before deleting all data.');
        return;
      }
    }
    try {
      localStorage.removeItem(GUEST_KEY);
      raw.current = null;
      protectedData.current = false;
      setWarning('');
      const next = emptyGuestMeter();
      setData(next);
      setError('');
      persist(next);
    } catch {
      setWarning('Browser data could not be cleared. Your current records have been kept.');
    }
  }

  return (
    <Stack spacing={2.5}>
      {warning && <Alert severity="warning" action={protectedData.current
        ? <Button color="inherit" size="small" onClick={() => {
          if (window.confirm('Reload and discard changes that are only in this tab?')) window.location.reload();
        }}>Reload</Button>
        : <Button color="inherit" size="small" onClick={() => persist(data)}>Retry save</Button>}>
        {warning}
      </Alert>}
      <MeterDetailsPage selectedMeter={data.meter}
        error={error}
        selectedContent={<Stack spacing={2.5}>
          <ForecastPanel forecast={forecastLocally(data.balances, now)} loading={false}
            action={(moreButton) => <LedgerPanel key={data.meter.id} busy={false} loading={false} error=""
              leadingAction={moreButton}
              onCreateBalance={(kwh, at) => change(() => recordGuestBalance(data, kwh, at))} />}
            more={<Stack spacing={2}>
              <BalanceHistory balances={data.balances} busy={false} loading={false}
                onUpdate={(item, kwh, at) => change(() => recordGuestBalance(data, kwh, at, item.id))}
                onDelete={item => change(() => ({ ...data,
                  balances: data.balances.filter(entry => entry.id !== item.id) }))} />
              <Button size="small" color="error" startIcon={<DeleteOutlineIcon />} variant="contained"
                sx={{ alignSelf: 'flex-start' }} onClick={() => void clear()}>Delete All</Button>
            </Stack>} />
          {native && data.balances.length > 0 && (!warning || remindersOn) &&
            <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
            <Button aria-pressed={remindersOn} color="secondary" disabled={reminderBusy}
              onClick={() => void toggleReminders()}
              startIcon={<CircleNotificationsOutlinedIcon />}
              variant={remindersOn ? 'outlined' : 'contained'}>
              {remindersOn ? 'Disable Reminders' : 'Enable Reminders'}
            </Button>
            <Typography color="text.secondary" variant="caption">Weekly estimates and an alert near 10 kWh.</Typography>
          </Stack>}
          {native && reminderError && <Alert severity="warning">{reminderError}</Alert>}
        </Stack>} />
    </Stack>
  );
}
