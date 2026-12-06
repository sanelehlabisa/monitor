import { beforeEach, expect, it, vi } from 'vitest';
import { LocalNotifications } from '@capacitor/local-notifications';

import type { BalanceEntry } from '../../lib/api';
import { disableReminders, enableReminders, planReminders, refreshReminders } from './reminders';

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: vi.fn(), requestPermissions: vi.fn(), getPending: vi.fn(),
    cancel: vi.fn(), schedule: vi.fn(),
  },
}));

const notifications = vi.mocked(LocalNotifications);
const now = new Date(2026, 11, 6, 10);
const reading: BalanceEntry = {
  id: '00000000-0000-0000-0000-000000000001', meter_id: '00000000-0000-0000-0000-000000000002',
  balance_kwh: '100.000', occurred_at: new Date(2026, 11, 6, 9).toISOString(),
  created_at: now.toISOString(), updated_at: now.toISOString(),
};

let pending: { id: number }[];
let saved: Map<string, string>;

beforeEach(() => {
  vi.clearAllMocks();
  pending = [];
  saved = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => { saved.set(key, value); },
    removeItem: (key: string) => { saved.delete(key); },
  });
  notifications.checkPermissions.mockResolvedValue({ display: 'granted' });
  notifications.requestPermissions.mockResolvedValue({ display: 'granted' });
  notifications.getPending.mockImplementation(async () => ({ notifications: pending as never[] }));
  notifications.cancel.mockImplementation(async ({ notifications: items }) => {
    const ids = new Set(items.map(item => item.id));
    pending = pending.filter(item => !ids.has(item.id));
  });
  notifications.schedule.mockImplementation(async ({ notifications: items }) => {
    pending.push(...items);
    return { notifications: items.map(({ id }) => ({ id })) };
  });
});

it('plans twelve local Mondays and one future 10 kWh alert from a reading', () => {
  const plan = planReminders([reading], now);
  expect(plan).toHaveLength(13);
  expect(plan.slice(0, 12).every(item => item.schedule?.at?.getDay() === 1
    && item.schedule.at.getHours() === 9 && item.isExactNotification === false)).toBe(true);
  expect(plan[0].body).toContain('90.0 kWh');
  expect(plan[0].body).toContain('9.0 days');
  expect(plan[12].schedule?.at?.getTime()).toBeGreaterThan(now.getTime());
  expect(planReminders([], now)).toEqual([]);
});

it('does not opt in or schedule when notification permission is denied', async () => {
  notifications.checkPermissions.mockResolvedValue({ display: 'denied' });
  notifications.requestPermissions.mockResolvedValue({ display: 'denied' });
  expect(await enableReminders()).toBe(false);
  expect(saved.size).toBe(0);
  expect(notifications.schedule).not.toHaveBeenCalled();
});

it('replaces pending messages, avoids repeating a delivered low alert, and cancels on disable', async () => {
  expect(await enableReminders()).toBe(true);
  await refreshReminders([reading], true, now);
  await refreshReminders([reading], true, new Date(now.getTime() + 60_000));
  expect(pending).toHaveLength(13);
  pending = pending.filter(item => item.id !== 118013); // The phone delivered the low alert.
  await refreshReminders([reading], true, new Date(now.getTime() + 120_000));
  expect(pending).toHaveLength(12);
  await refreshReminders([{ ...reading, balance_kwh: '80.000' }], true, now);
  expect(pending).toHaveLength(13);
  await refreshReminders([], true, now);
  expect(pending).toHaveLength(0);
  await disableReminders();
  expect(saved.size).toBe(0);
});
