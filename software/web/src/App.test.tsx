import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import App from './App';
import { LoginPage } from './routes/login/LoginPage';
import { MeterSearch } from './routes/meters/components/MeterSearch';
import { MeterSection } from './routes/meters/components/MeterSection';
import { ForecastPanel } from './routes/meters/components/ForecastPanel';
import { BalanceHistory, LedgerPanel } from './routes/meters/components/LedgerPanel';
import { SharingPanel } from './routes/meters/components/SharingPanel';
import { MetersPage } from './routes/meters/MetersPage';
import { MeterDetailsPage } from './routes/meters/MeterDetailsPage';
import { Navigation } from './components/Navigation';
import type { Forecast } from './lib/api';
import { GUEST_KEY, loadGuestMeter } from './routes/guest/localMeter';
import { forecastLocally } from './routes/guest/forecast';

const noAction = () => undefined;
const yes = async () => true;
const notEnoughForecast: Forecast = {
  status: 'not_enough_data',
  as_of: '2026-10-09T12:00:00Z',
  planning_at: '2026-11-01T00:00:00Z',
  planning_days: 30,
  latest_actual_balance_kwh: null,
  latest_actual_at: null,
  daily_usage_kwh: null,
  estimated_balance_kwh: null,
  remaining_days: null,
  run_out_at: null,
  recommended_monthly_top_up_kwh: null,
  monthly_requirement_kwh: null,
  intervals_used: 0,
};
describe('Monitor authentication UI', () => {
  it('keeps old guest balances while removing stored top-up history', () => {
    const meterId = '00000000-0000-0000-0000-000000000001';
    const at = '2026-10-09T10:00:00Z';
    let raw = JSON.stringify({ version: 1,
      meter: { id: meterId, name: 'Home', created_at: at, updated_at: at },
      balances: [{ id: '00000000-0000-0000-0000-000000000010', meter_id: meterId,
        balance_kwh: '42.125', occurred_at: at, created_at: at, updated_at: at }],
      topUps: [{ top_up_kwh: '20.000' }],
    });
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => key === GUEST_KEY ? raw : null,
      setItem: (_key: string, value: string) => { raw = value; },
    });
    try {
      const loaded = loadGuestMeter();
      expect(loaded.data.version).toBe(2);
      expect(loaded.data.balances[0].balance_kwh).toBe('42.125');
      expect(raw).not.toContain('topUps');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('skips a rising guest interval and anchors the estimate to the new reading', () => {
    const meterId = '00000000-0000-0000-0000-000000000001';
    const start = Date.parse('2026-10-01T08:00:00Z');
    const readings = [100, 90, 150].map((value, index) => ({
      id: `00000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`,
      meter_id: meterId,
      balance_kwh: `${value}.000`,
      occurred_at: new Date(start + index * 86_400_000).toISOString(),
      created_at: new Date(start).toISOString(), updated_at: new Date(start).toISOString(),
    }));
    const result = forecastLocally(readings, new Date(start + 3 * 86_400_000));
    expect(result.status).toBe('available');
    expect(result.intervals_used).toBe(1);
    expect(result.daily_usage_kwh).toBe('10.000000');
    expect(result.estimated_balance_kwh).toBe('140.000');
  });

  it('combines stacked branding, Back and direct red Log out in one row', () => {
    const markup = renderToStaticMarkup(
      <Navigation busy={false} onBack={noAction} onLogout={noAction}
        user={{ id: 7, email: 'admin@example.test', is_admin: true }} />,
    );
    expect(markup).toContain('<nav');
    expect(markup).toContain('>Log out</button>');
    expect(markup).toContain('MuiButton-colorError');
    expect(markup).toContain('LogoutIcon');
    expect(markup).not.toContain('admin@example.test');
    expect(markup).not.toContain('AccountCircleIcon');
    expect(markup).not.toContain('Account menu');
    expect(markup).not.toContain('aria-haspopup');
    expect(markup).toContain('>Back</button>');
    expect(markup).toContain('ArrowBackIcon');
    expect(markup).toContain('minmax(0, 1fr) auto minmax(0, 1fr)');
    expect(markup).toContain('src="/monitor-logo.png"');
    expect(markup).toContain('>Monitor</span>');
    expect(markup.indexOf('>Back</button>')).toBeLessThan(markup.indexOf('src="/monitor-logo.png"'));
    expect(markup.indexOf('src="/monitor-logo.png"')).toBeLessThan(markup.indexOf('>Monitor</span>'));
    expect(markup.indexOf('>Monitor</span>')).toBeLessThan(markup.indexOf('>Log out</button>'));
    expect(markup).not.toContain('Admin');
    expect(markup).not.toContain('roventics-logo.png');
    expect(markup).not.toContain('Roventics Monitor');
    const signedOut = renderToStaticMarkup(
      <Navigation busy={false} onBack={noAction} onLogout={noAction} user={null} />,
    );
    expect(signedOut).not.toContain('Account menu');
    expect(signedOut).not.toContain('Log out');
    expect(signedOut).not.toContain('LogoutIcon');
    expect(signedOut).not.toContain('>Back</button>');
    expect(signedOut).not.toContain('<nav');
    expect(signedOut).toContain('<header');
    expect(signedOut).toContain('src="/monitor-logo.png"');
    expect(signedOut).toContain('>Monitor</span>');
  });

  it('keeps list branding without Back and disables navigation during pending work', () => {
    const user = { id: 7, email: 'owner@example.test', is_admin: false };
    const list = renderToStaticMarkup(<Navigation busy={false} onLogout={noAction} user={user} />);
    expect(list).not.toContain('>Back</button>');
    expect(list).toContain('src="/monitor-logo.png"');
    expect(list).toContain('>Log out</button>');
    expect(list).not.toContain('owner@example.test');
    const busy = renderToStaticMarkup(<Navigation busy onBack={noAction} onLogout={noAction} user={user} />);
    expect(busy.match(/<button\b[^>]*disabled=""/g)).toHaveLength(2);
  });

  it('renders both entry choices on the landing page without a navigation header', () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).not.toContain('src="/monitor-logo.png"');
    expect(markup).not.toContain('Main navigation');
    expect(markup).not.toContain('<header');
    expect(markup).toContain('src="/roventics-logo.png"');
    expect(markup).toContain('by Roventics');
    expect(markup).toContain('href="https://roventics.com"');
    expect(markup).toContain('aria-label="Visit Roventics"');
    expect(markup).toContain('#005aae');
    expect(markup).toContain('#ffffff');
    expect(markup).toContain('Segoe UI');
    expect(markup).toContain('system-ui');
    expect(markup).not.toContain('Roventics Monitor');
    expect(markup).toContain('Log In');
    expect(markup).toContain('or without email');
    expect(markup).toContain('Open Monitor without email');
    expect(markup).toContain('Illustration of a prepaid meter and remaining electricity');
    expect(markup).toContain('MuiContainer-maxWidthLg');
    expect(markup).not.toContain('Loading your session');
  });

  it('shows the same landing choices at the existing /login URL', () => {
    vi.stubGlobal('window', { location: { pathname: '/login' } });
    try {
      const markup = renderToStaticMarkup(<App />);
      expect(markup).toContain('When will your electricity run out?');
      expect(markup).toContain('Log In');
      expect(markup).toContain('Open Monitor without email');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders the email and code steps as one compact flow', () => {
    const emailMarkup = renderToStaticMarkup(
      <LoginPage
        busy={false}
        code=""
        email=""
        error=""
        notice=""
        onBack={noAction}
        onCodeChange={noAction}
        onEmailChange={noAction}
        onResend={noAction}
        onSubmit={noAction}
        step="email"
      />,
    );
    const codeMarkup = renderToStaticMarkup(
      <LoginPage
        busy={false}
        code="123456"
        email="user@example.test"
        error=""
        notice="Code sent"
        onBack={noAction}
        onCodeChange={noAction}
        onEmailChange={noAction}
        onResend={noAction}
        onSubmit={noAction}
        step="code"
      />,
    );

    expect(emailMarkup).toContain('Log In');
    expect(emailMarkup).toContain('Next');
    expect(emailMarkup).not.toContain('Open Monitor without email');
    expect(emailMarkup).not.toContain('MuiCard-root');
    expect(codeMarkup).not.toContain('MuiCard-root');
    expect(codeMarkup).toContain('Check your email');
    expect(codeMarkup).toContain('user@example.test');
    expect(codeMarkup).toContain('Resend code');
    expect(codeMarkup).toContain('Back');
    expect(codeMarkup).not.toContain('Change email');
    expect(codeMarkup).not.toContain('Open Monitor without email');
  });

  it('renders an honest signed-in meter empty state and compact Add action', () => {
    const markup = renderToStaticMarkup(
      <MeterSection error="">
        <MetersPage
          busy={false}
          error=""
          isAdmin={false}
          loading={false}
          meters={[]}
          name=""
          onCreate={noAction}
          onDelete={noAction}
          onRename={yes}
          onNameChange={noAction}
          onSelect={noAction}
          search=""
        />
      </MeterSection>,
    );

    expect(markup).toContain('Meters');
    expect(markup).toContain('No meters yet');
    expect(markup).not.toContain('MuiCard-root');
    expect(markup).not.toContain('Meter name');
    expect(markup).toContain('>Add Meter</button>');
    expect(markup).not.toContain('Search meters');
    expect(markup).not.toContain('Clear search');
    expect(markup).not.toContain('Log out');
    expect(markup).not.toContain('estimated balance');
  });

  it('keeps header search clearable with an active filter and an empty draft', () => {
    const search = <MeterSearch busy={false} value="" active onChange={noAction} onSubmit={noAction} onClear={noAction} />;
    const markup = renderToStaticMarkup(<MetersPage busy={false} error="" isAdmin loading={false}
      meters={[]} name="" onCreate={noAction} onDelete={noAction} onRename={yes}
      onNameChange={noAction} onSelect={noAction} search="" searchControl={search} />);
    expect(markup).toContain('Search meters');
    expect(markup).toContain('Name or member email');
    expect(markup).toContain('aria-label="Search meters"');
    expect(markup).toContain('SearchIcon');
    expect(markup).toContain('aria-label="Clear search"');
    expect(markup).toContain('ClearIcon');
    expect(markup).not.toMatch(/<button\b[^>]*disabled=""/);
    const detail = renderToStaticMarkup(<MeterSection error="" />);
    expect(detail).not.toContain('Search meters');
    const pending = renderToStaticMarkup(<MeterSearch busy value="Home" active onChange={noAction} onSubmit={noAction} onClear={noAction} />);
    expect(pending.match(/<button\b[^>]*disabled=""/g)).toHaveLength(2);
  });

  it('renders a selectable list and honest selected-meter state', () => {
    const meter = {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Home',
      owner_email: 'user@example.test',
      created_at: '2026-10-09T10:00:00Z',
      updated_at: '2026-10-09T10:00:00Z',
    };
    const listMarkup = renderToStaticMarkup(
      <MetersPage
        busy={false}
        error=""
        isAdmin={false}
        loading={false}
        meters={[meter]}
        name=""
        onCreate={noAction}
        onDelete={noAction}
        onRename={yes}
        onNameChange={noAction}
        onSelect={noAction}
        search=""
      />,
    );
    const selectedMarkup = renderToStaticMarkup(
      <MeterDetailsPage
        error=""
        selectedContent={<ForecastPanel forecast={notEnoughForecast} loading={false}
          action={(moreButton) => <LedgerPanel busy={false} error="" loading={false} leadingAction={moreButton} onCreateBalance={yes} />} />}
        selectedMeter={meter}
      />,
    );

    expect(listMarkup).toContain('Home');
    expect(listMarkup).toContain('<ol');
    expect(listMarkup).toContain('<li');
    expect(listMarkup).toContain('>1.</span>');
    expect(listMarkup).toContain('aria-label="View Home"');
    expect(listMarkup).toContain('aria-label="Edit Home"');
    expect(listMarkup).toContain('aria-label="Delete Home"');
    expect(listMarkup).toContain('EditOutlinedIcon');
    expect(listMarkup).toContain('DeleteOutlinedIcon');
    expect(selectedMarkup).not.toContain('Back to meters');
    expect(selectedMarkup).not.toContain('aria-label="Edit meter name"');
    expect(selectedMarkup).toContain('Meter: Home');
    expect(selectedMarkup).not.toContain(meter.id);
    expect(selectedMarkup).not.toContain('Created by:');
    expect(selectedMarkup).not.toContain('user@example.test');
    expect(selectedMarkup).toContain('Add your first balance');
    expect(selectedMarkup).toContain('Add Balance');
    expect(selectedMarkup).not.toContain('>Edit</button>');
    expect(selectedMarkup).not.toContain('Advanced');
    expect(selectedMarkup).not.toContain('id="selected-meter-name"');
    expect(selectedMarkup).not.toContain('SaveOutlinedIcon');
    expect(selectedMarkup).not.toContain('Delete meter');
    expect(selectedMarkup).not.toContain('Meter settings');
  });

  it('renders the single admin meter list with owner emails and no scope tabs', () => {
    const otherMeter = {
      id: '00000000-0000-0000-0000-000000000002',
      name: 'Shop',
      owner_email: 'owner@example.test',
      created_at: '2026-10-09T10:00:00Z',
      updated_at: '2026-10-09T10:00:00Z',
    };
    const ownMeter = {
      ...otherMeter,
      id: '00000000-0000-0000-0000-000000000003',
      name: 'Admin home',
      owner_email: 'admin@example.test',
    };
    const sharedMeter = {
      ...otherMeter,
      id: '00000000-0000-0000-0000-000000000004',
      name: 'Shared home',
    };
    const markup = renderToStaticMarkup(
      <MeterSection error="">
        <MetersPage
          busy={false}
          error=""
          isAdmin
          loading={false}
          meters={[ownMeter, sharedMeter, otherMeter]}
          name=""
          onCreate={noAction}
          onDelete={noAction}
          onRename={yes}
          onNameChange={noAction}
          onSelect={noAction}
          search=""
        />
      </MeterSection>,
    );

    expect(markup).toContain('Meters');
    expect(markup).not.toContain('Meter profiles');
    expect(markup).not.toContain('role="tab"');
    expect(markup).toContain('Admin home');
    expect(markup).toContain('Shared home');
    expect(markup).toContain('Shop');
    expect(markup).toContain('admin@example.test');
    expect(markup).toContain('owner@example.test');
    expect(markup).toContain('Created by');
    expect(markup).toContain('aria-label="Edit Shop"');
    expect(markup).toContain('aria-label="Delete Shop"');
    expect(markup).not.toContain('aria-label="Search meters"');
    expect(markup).toContain('>Add Meter</button>');
  });

  it('shows balance as the primary action with history ready for Show more', () => {
    const balance = {
      id: '00000000-0000-0000-0000-000000000010',
      meter_id: '00000000-0000-0000-0000-000000000001',
      balance_kwh: '42.125',
      occurred_at: '2026-10-09T10:00:00Z',
      created_at: '2026-10-09T10:01:00Z',
      updated_at: '2026-10-09T10:01:00Z',
    };
    const action = renderToStaticMarkup(
      <LedgerPanel
        busy={false}
        error=""
        loading={false}
        onCreateBalance={yes}
      />,
    );
    const markup = renderToStaticMarkup(
      <BalanceHistory
        balances={[balance]}
        busy={false}
        loading={false}
        onDelete={yes}
        onUpdate={yes}
      />,
    );

    expect(action).toContain('Add Balance');
    expect(action).not.toContain('History');
    expect(markup).toContain('42.125 kWh');
    expect(markup).not.toContain('Record top-up');
    expect(markup).not.toContain('Remaining balance (kWh)');
    expect(markup).toContain('aria-label="History"');
    expect(markup).not.toContain('<details');
    expect(markup).not.toContain('Top-up records');
    expect(markup).toContain('Actual balance');
    expect(markup).not.toContain('Purchased top-up');
    expect(markup).toContain('Edit');
    expect(markup).toContain('Delete');
  });

  it('shows concise sharing controls without invented member rows', () => {
    const markup = renderToStaticMarkup(
      <SharingPanel meterId="00000000-0000-0000-0000-000000000001"
        user={{ id: 7, email: 'member@example.test', is_admin: false }}
        busy={false} onChanged={async () => undefined} onUnavailable={noAction} onPendingChange={noAction} />,
    );
    expect(markup).toContain('Sharing');
    expect(markup).not.toContain('Monthly planning reminders');
    expect(markup).toContain('aria-label="Sharing"');
    expect(markup).not.toContain('<details');
    expect(markup).toContain('Add Member');
    expect(markup).not.toContain('Member email');
    expect(markup).not.toContain('Leave meter');
    expect(markup).not.toContain('Invite');
  });

  it('renders an honest empty ledger without estimates', () => {
    const markup = renderToStaticMarkup(
      <BalanceHistory
        balances={[]}
        busy={false}
        loading={false}
        onDelete={yes}
        onUpdate={yes}
      />,
    );

    expect(markup).toContain('No balance records yet');
    expect(markup).not.toContain('remaining days');
  });

  it('shows the two estimate figures and balance action without secondary planning values', () => {
    const forecast: Forecast = {
      status: 'available',
      as_of: '2026-10-09T12:00:00Z',
      planning_at: '2026-11-01T00:00:00Z',
      planning_days: 30,
      latest_actual_balance_kwh: '42.125',
      latest_actual_at: '2026-10-09T10:00:00Z',
      daily_usage_kwh: '5.000000',
      estimated_balance_kwh: '41.708',
      remaining_days: '8.34',
      run_out_at: '2026-10-17T20:09:36Z',
      recommended_monthly_top_up_kwh: '108.292',
      monthly_requirement_kwh: '150.000',
      intervals_used: 2,
    };

    const markup = renderToStaticMarkup(<ForecastPanel forecast={forecast} loading={false}
      action={(moreButton) => <LedgerPanel busy={false} error="" loading={false} leadingAction={moreButton} onCreateBalance={yes} />}
      more={<div>History and Sharing</div>} />);

    expect(markup).toContain('aria-label="Estimate"');
    expect(markup).toContain('41.708 kWh');
    expect(markup).toContain('8.34 days');
    expect(markup).toContain('Predicted run-out');
    expect(markup).toContain('Add Balance');
    expect(markup).toContain('Show more');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('History and Sharing');
    expect(markup).toContain('repeat(2, minmax(0, 1fr))');
    expect(markup).not.toContain('Additional top-up');
    expect(markup).not.toContain('Monthly requirement');
    expect(markup).not.toContain('Calculation details');
    expect(markup).not.toContain('Advanced');
  });

  it('shows a first-balance estimate without extra calculation text', () => {
    const forecast: Forecast = {
      ...notEnoughForecast, status: 'available',
      latest_actual_balance_kwh: '100.000', latest_actual_at: notEnoughForecast.as_of,
      daily_usage_kwh: '10.000000', estimated_balance_kwh: '100.000',
      remaining_days: '10.00', run_out_at: '2026-10-19T12:00:00Z',
      recommended_monthly_top_up_kwh: '200.000', intervals_used: 0,
      monthly_requirement_kwh: '300.000',
    };
    const starting = renderToStaticMarkup(<ForecastPanel forecast={forecast} loading={false} />);
    expect(starting).toContain('100.000 kWh');
    expect(starting).toContain('10.00 days');
    expect(starting).not.toContain('200.000 kWh');
    expect(starting).not.toContain('10 kWh/day');
  });

  it('withholds numbers for inconsistent forecast history', () => {
    const markup = renderToStaticMarkup(
      <ForecastPanel
        forecast={{ ...notEnoughForecast, status: 'inconsistent_history' }}
        loading={false}
      />,
    );

    expect(markup).toContain('cannot estimate usage yet');
    expect(markup).not.toContain('Estimated balance');
  });

  it.each(['not_enough_data', 'inconsistent_history'] as const)(
    'withholds planning amounts without usable data for %s', (status) => {
      const markup = renderToStaticMarkup(<ForecastPanel forecast={{ ...notEnoughForecast, status }} loading={false} />);
      expect(markup).not.toContain('Next monthly top-up:');
      expect(markup).not.toContain('Additional top-up');
      expect(markup).not.toContain('Monthly requirement');
      expect(markup).not.toContain('Predicted run-out');
      expect(markup).not.toContain(' kWh');
    },
  );

  it('shows a retry state rather than loading forever without a forecast', () => {
    const markup = renderToStaticMarkup(
      <ForecastPanel forecast={null} loading={false} />,
    );

    expect(markup).toContain('Estimates unavailable');
    expect(markup).toContain('Retry to load them');
    expect(markup).not.toContain('Loading forecast');
    expect(markup).not.toContain('Planning estimate');
    expect(markup).not.toContain('Not enough data');
  });

  it('shows loading only while a forecast request is pending', () => {
    const markup = renderToStaticMarkup(
      <ForecastPanel forecast={notEnoughForecast} loading={true} />,
    );

    expect(markup).toContain('Loading forecast');
    expect(markup).not.toContain('Refresh to try again');
    expect(markup).not.toContain('Not enough data');
  });

  it('explains a valid zero-use forecast without a fake run-out', () => {
    const markup = renderToStaticMarkup(
      <ForecastPanel
        forecast={{
          ...notEnoughForecast,
          status: 'available',
          latest_actual_balance_kwh: '10.000',
          latest_actual_at: '2026-10-09T10:00:00Z',
          daily_usage_kwh: '0.000000',
          estimated_balance_kwh: '10.000',
          recommended_monthly_top_up_kwh: '0.000',
          monthly_requirement_kwh: '0.000',
          intervals_used: 1,
        }}
        loading={false}
      />,
    );

    expect(markup).toContain('No finite run-out');
    expect(markup).toContain('No run-out at observed use');
    expect(markup).toContain('0.000 kWh');
    expect(markup).not.toContain('Next monthly top-up:');
  });

});
