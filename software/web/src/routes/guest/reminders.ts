import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';

import type { BalanceEntry } from '../../lib/api';
import { forecastLocally } from './forecast';

const OPT_IN_KEY = 'monitor.reminders.v1';
const LOW_ALERT_KEY = 'monitor.reminders.low.v1';
const WEEKLY_IDS = Array.from({ length: 12 }, (_, index) => 118001 + index);
const LOW_ID = 118013;
const OWN_IDS = new Set([...WEEKLY_IDS, LOW_ID]);
const DAY_MS = 86_400_000;

let pendingWork: Promise<void> = Promise.resolve();

function serial(work: () => Promise<void>): Promise<void> {
  const next = pendingWork.then(work, work);
  pendingWork = next.catch(() => {});
  return next;
}

function readingKey(balances: BalanceEntry[]): string {
  return [...balances].sort((a, b) => a.id.localeCompare(b.id))
    .map(({ id, occurred_at, balance_kwh }) => `${id}:${occurred_at}:${balance_kwh}`).join('|');
}

function nextMonday(now: Date): Date {
  const monday = new Date(now);
  monday.setHours(9, 0, 0, 0);
  monday.setDate(monday.getDate() + (8 - monday.getDay()) % 7);
  if (monday.getTime() <= now.getTime()) monday.setDate(monday.getDate() + 7);
  return monday;
}

/** A finite plan that stays useful while the app is closed. Dates use phone-local time. */
export function planReminders(balances: BalanceEntry[], now = new Date(), includeLow = true): LocalNotificationSchema[] {
  const current = forecastLocally(balances, now);
  if (current.status !== 'available') return [];
  const firstMonday = nextMonday(now);
  const weekly = WEEKLY_IDS.map((id, index) => {
    const at = new Date(firstMonday);
    at.setDate(at.getDate() + index * 7);
    const estimate = forecastLocally(balances, at);
    const balance = Number(estimate.estimated_balance_kwh).toFixed(1);
    const days = estimate.remaining_days === null ? null : Number(estimate.remaining_days).toFixed(1);
    return {
      id, title: 'Electricity estimate',
      body: days === null
        ? `About ${balance} kWh left. No projected run-out at current use.`
        : `About ${balance} kWh left, around ${days} days remaining.`,
      schedule: { at }, isExactNotification: false,
    };
  });
  const rate = Number(current.daily_usage_kwh);
  const balance = Number(current.estimated_balance_kwh);
  if (!includeLow || !Number.isFinite(rate) || rate <= 0 || !Number.isFinite(balance)) return weekly;
  const crossing = now.getTime() + Math.max(0, (balance - 10) / rate) * DAY_MS;
  if (!Number.isFinite(crossing)) return weekly;
  const at = new Date(Math.max(now.getTime() + 60_000, crossing));
  if (!Number.isFinite(at.getTime())) return weekly;
  return [...weekly, {
    id: LOW_ID, title: 'Low electricity estimate',
    body: 'Your balance may be near 10 kWh. Record a fresh reading to check.',
    schedule: { at }, isExactNotification: false,
  }];
}

export function remindersEnabled(): boolean {
  try { return localStorage.getItem(OPT_IN_KEY) === 'on'; } catch { return false; }
}

/** Permission is requested only by the user's Enable Reminders action. */
export async function enableReminders(): Promise<boolean> {
  const current = await LocalNotifications.checkPermissions();
  const permission = current.display === 'granted' ? current : await LocalNotifications.requestPermissions();
  if (permission.display !== 'granted') return false;
  localStorage.setItem(OPT_IN_KEY, 'on');
  return true;
}

async function cancelOwn(notifications: { id: number }[]): Promise<void> {
  const ours = notifications.filter(({ id }) => OWN_IDS.has(id)).map(({ id }) => ({ id }));
  if (ours.length) await LocalNotifications.cancel({ notifications: ours });
}

/** Serialize replacements so a fast edit cannot restore an older schedule. */
export function refreshReminders(balances: BalanceEntry[], enabled: boolean, now = new Date()): Promise<void> {
  return serial(async () => {
    const pending = await LocalNotifications.getPending();
    if (!enabled) {
      await cancelOwn(pending.notifications);
      return;
    }
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') {
      throw new Error('Notifications are disabled on this phone. Enable them again to continue.');
    }
    const key = readingKey(balances);
    const previousLow = localStorage.getItem(LOW_ALERT_KEY);
    const lowPending = pending.notifications.some(({ id }) => id === LOW_ID);
    const plan = planReminders(balances, now, previousLow !== key || lowPending);
    await cancelOwn(pending.notifications);
    if (plan.length) await LocalNotifications.schedule({ notifications: plan });
    if (!balances.length || (previousLow !== key && !plan.some(({ id }) => id === LOW_ID))) {
      localStorage.removeItem(LOW_ALERT_KEY);
    } else if (plan.some(({ id }) => id === LOW_ID)) {
      localStorage.setItem(LOW_ALERT_KEY, key);
    }
  });
}

export function disableReminders(): Promise<void> {
  return serial(async () => {
    await cancelOwn((await LocalNotifications.getPending()).notifications);
    localStorage.removeItem(OPT_IN_KEY);
    localStorage.removeItem(LOW_ALERT_KEY);
  });
}
