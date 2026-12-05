"""Checks for the balance-only deterministic forecast."""

from datetime import UTC, datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4

from app.modules.balance_entries import BalanceEntry
from app.modules.forecasting import run_forecast_model

START = datetime(2026, 10, 1, 8, tzinfo=UTC)


def _balance(kwh: str, occurred_at: datetime) -> BalanceEntry:
    return BalanceEntry(uuid4(), uuid4(), Decimal(kwh), occurred_at, occurred_at, occurred_at)


def test_first_balance_uses_starting_rate() -> None:
    result = run_forecast_model([_balance("20", START)], START)
    assert result.status == "available"
    assert result.daily_usage_kwh == Decimal("10.000000")
    assert result.intervals_used == 0
    assert result.estimated_balance_kwh == Decimal("20.000")
    assert result.remaining_days == Decimal("2.00")
    assert result.monthly_requirement_kwh == Decimal("300.000")


def test_empty_and_future_readings_do_not_forecast() -> None:
    assert run_forecast_model([], START).status == "not_enough_data"
    assert run_forecast_model([_balance("20", START + timedelta(seconds=1))], START).status == "inconsistent_history"


def test_decreasing_balances_measure_usage_and_monthly_need() -> None:
    readings = [_balance("300", START), _balance("270", START + timedelta(days=2))]
    result = run_forecast_model(readings, START + timedelta(days=2))
    assert result.daily_usage_kwh == Decimal("15.000000")
    assert result.intervals_used == 1
    assert result.remaining_days == Decimal("18.00")
    assert result.monthly_requirement_kwh == Decimal("450.000")


def test_rising_interval_is_skipped_and_new_balance_anchors_forecast() -> None:
    readings = [
        _balance("100", START),
        _balance("90", START + timedelta(days=1)),
        _balance("150", START + timedelta(days=2)),
    ]
    result = run_forecast_model(readings, START + timedelta(days=3))
    assert result.status == "available"
    assert result.intervals_used == 1
    assert result.daily_usage_kwh == Decimal("10.000000")
    assert result.estimated_balance_kwh == Decimal("140.000")


def test_only_rising_interval_falls_back_to_starting_rate() -> None:
    result = run_forecast_model([_balance("20", START), _balance("50", START + timedelta(days=1))],
                                START + timedelta(days=1))
    assert result.status == "available"
    assert result.intervals_used == 0
    assert result.daily_usage_kwh == Decimal("10.000000")
    assert result.estimated_balance_kwh == Decimal("50.000")


def test_zero_use_and_exhausted_balance() -> None:
    still = run_forecast_model([_balance("10", START), _balance("10", START + timedelta(days=2))],
                               START + timedelta(days=3))
    assert still.daily_usage_kwh == Decimal("0.000000")
    assert still.run_out_at is None
    assert still.estimated_balance_kwh == Decimal("10.000")
    empty = run_forecast_model([_balance("5", START)], START + timedelta(days=1))
    assert empty.estimated_balance_kwh == Decimal("0.000")
    assert empty.remaining_days == Decimal("0.00")


def test_timezone_normalization_and_aware_time() -> None:
    readings = [_balance("10", START), _balance("8", START + timedelta(days=1))]
    local = START.astimezone(timezone(timedelta(hours=2))) + timedelta(days=2)
    result = run_forecast_model(readings, local)
    assert result.as_of == START + timedelta(days=2)
    assert result.estimated_balance_kwh == Decimal("6.000")
    try:
        run_forecast_model(readings, datetime(2026, 10, 3, 8))
    except ValueError:
        pass
    else:
        raise AssertionError("Naive forecast time must fail")
