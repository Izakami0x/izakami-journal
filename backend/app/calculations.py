"""Pure Decimal calculations for a single closed Trade.

This module deliberately has no database, ORM, API, or presentation dependencies.
It implements source-workbook single-Trade P/L, excursion, capture, and target formulas.
"""
from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Literal

PnlMode = Literal["R_ONLY", "CURRENCY"]
Outcome = Literal["WIN", "LOSS", "BE"]


@dataclass(frozen=True)
class TradeCalculationInput:
    """Persisted Trade/settings values required for a single-trade calculation."""

    direction: str
    entry_price: str
    initial_stop: str
    exit_price: str
    pnl_mode: PnlMode
    assumed_risk: str
    size: str | None = None
    fees: str = "0"
    value_per_point: str | None = None


@dataclass(frozen=True)
class TradeCalculation:
    """Unrounded single-trade calculation outputs."""

    risk_per_unit: Decimal
    risk_amount: Decimal
    gross_pl: Decimal
    net_pl: Decimal
    r_multiple: Decimal
    outcome: Outcome
    value_per_point: Decimal | None


def _decimal(value: str, field: str) -> Decimal:
    if not isinstance(value, str):
        raise ValueError(f"{field} must be supplied as a decimal string.")
    try:
        result = Decimal(value)
    except InvalidOperation:
        raise ValueError(f"{field} must be a valid decimal string.") from None
    if not result.is_finite():
        raise ValueError(f"{field} must be finite.")
    return result


def is_statistically_eligible(diagnostics: Mapping[str, object]) -> bool:
    """Return whether Phase 06 diagnostics permit all-statistics inclusion.

    Warnings and analysis-specific omissions do not exclude a Trade. The
    authoritative exclusion list is used rather than the convenience draft
    completeness flag or the diagnostics' derived has_exclusions field.
    """
    if not isinstance(diagnostics, Mapping):
        raise ValueError("Trade diagnostics must be a mapping.")
    exclusions = diagnostics.get("exclusions")
    if not isinstance(exclusions, list):
        raise ValueError("Trade diagnostics must contain an exclusions list.")
    return not exclusions


def calculate_trade_if_eligible(
    trade: TradeCalculationInput,
    diagnostics: Mapping[str, object],
) -> TradeCalculation | None:
    """Calculate a Trade only when Phase 06 reports no statistical exclusions."""
    if not is_statistically_eligible(diagnostics):
        return None
    return calculate_trade(trade)


def calculate_trade(trade: TradeCalculationInput) -> TradeCalculation:
    """Calculate source-workbook R-only or Currency P/L without intermediate rounding.

    R-only ignores Size, Fees/Slippage, and the instrument multiplier.
    Currency mode requires positive Size and uses multiplier 1 when no
    configured multiplier is supplied.
    """
    if trade.direction not in {"LONG", "SHORT"}:
        raise ValueError("Direction must be LONG or SHORT.")
    if trade.pnl_mode not in {"R_ONLY", "CURRENCY"}:
        raise ValueError("P/L mode must be R_ONLY or CURRENCY.")

    entry = _decimal(trade.entry_price, "Entry price")
    stop = _decimal(trade.initial_stop, "Initial stop")
    exit_price = _decimal(trade.exit_price, "Exit price")
    risk_per_unit = abs(entry - stop)
    if risk_per_unit == 0:
        raise ValueError("Initial stop must not equal Entry price.")
    if trade.direction == "LONG" and stop >= entry:
        raise ValueError("A Long initial stop must be below Entry price.")
    if trade.direction == "SHORT" and stop <= entry:
        raise ValueError("A Short initial stop must be above Entry price.")

    movement = (
        exit_price - entry
        if trade.direction == "LONG"
        else entry - exit_price
    )

    if trade.pnl_mode == "R_ONLY":
        risk_amount = _decimal(trade.assumed_risk, "Assumed risk")
        if risk_amount <= 0:
            raise ValueError("Assumed risk must be greater than zero.")
        r_multiple = movement / risk_per_unit
        gross_pl = r_multiple * risk_amount
        net_pl = gross_pl
        multiplier = None
    else:
        if trade.size is None:
            raise ValueError("Currency P/L requires Size greater than zero.")
        size = _decimal(trade.size, "Size")
        if size <= 0:
            raise ValueError("Currency P/L requires Size greater than zero.")
        multiplier = (
            Decimal("1")
            if trade.value_per_point is None
            else _decimal(trade.value_per_point, "Value per point")
        )
        if multiplier <= 0:
            raise ValueError("Value per point must be greater than zero.")
        fees = _decimal(trade.fees, "Fees/slippage")
        if fees < 0:
            raise ValueError("Fees/slippage must not be negative.")
        risk_amount = risk_per_unit * size * multiplier
        # Algebraically equivalent to the workbook formula, but avoids an
        # unnecessary repeating division before multiplying the exact inputs.
        gross_pl = movement * size * multiplier
        net_pl = gross_pl - fees
        r_multiple = net_pl / risk_amount

    outcome: Outcome
    if net_pl > 0:
        outcome = "WIN"
    elif net_pl < 0:
        outcome = "LOSS"
    else:
        outcome = "BE"

    return TradeCalculation(
        risk_per_unit=risk_per_unit,
        risk_amount=risk_amount,
        gross_pl=gross_pl,
        net_pl=net_pl,
        r_multiple=r_multiple,
        outcome=outcome,
        value_per_point=multiplier,
    )


@dataclass(frozen=True)
class TradeExcursion:
    """Unrounded MAE/MFE and winner capture values, expressed in R."""

    mae_r: Decimal | None
    mfe_r: Decimal | None
    capture_pct: Decimal | None


@dataclass(frozen=True)
class TargetTest:
    """MFE-frequency target estimate over trades with recorded numeric MFE."""

    target_r: Decimal
    eligible_count: int
    reached_count: int
    reach_probability: Decimal
    estimated_expectancy_r: Decimal


def calculate_excursions(
    *,
    direction: str,
    entry_price: str,
    initial_stop: str,
    mae_price: str | None,
    mfe_price: str | None,
    realized_r: str | None = None,
) -> TradeExcursion:
    """Calculate direction-aware MAE/MFE in R and winner capture.

    Missing excursion prices remain unavailable. Excursion distances are
    floored at zero. Capture is defined only when realized R and MFE are both
    positive; it makes no claim about the order of intratrade price events.
    """
    if direction not in {"LONG", "SHORT"}:
        raise ValueError("Direction must be LONG or SHORT.")

    entry = _decimal(entry_price, "Entry price")
    stop = _decimal(initial_stop, "Initial stop")
    risk_per_unit = abs(entry - stop)
    if risk_per_unit == 0:
        raise ValueError("Initial stop must not equal Entry price.")
    if direction == "LONG" and stop >= entry:
        raise ValueError("A Long initial stop must be below Entry price.")
    if direction == "SHORT" and stop <= entry:
        raise ValueError("A Short initial stop must be above Entry price.")

    mae_r = None
    if mae_price is not None:
        mae = _decimal(mae_price, "MAE price")
        if mae <= 0:
            raise ValueError("MAE price must be greater than zero.")
        adverse_distance = (
            entry - mae if direction == "LONG" else mae - entry
        )
        mae_r = max(adverse_distance, Decimal("0")) / risk_per_unit

    mfe_r = None
    if mfe_price is not None:
        mfe = _decimal(mfe_price, "MFE price")
        if mfe <= 0:
            raise ValueError("MFE price must be greater than zero.")
        favorable_distance = (
            mfe - entry if direction == "LONG" else entry - mfe
        )
        mfe_r = max(favorable_distance, Decimal("0")) / risk_per_unit

    capture_pct = None
    if realized_r is not None and mfe_r is not None:
        realized = _decimal(realized_r, "Realized R")
        if realized > 0 and mfe_r > 0:
            capture_pct = realized / mfe_r

    return TradeExcursion(
        mae_r=mae_r,
        mfe_r=mfe_r,
        capture_pct=capture_pct,
    )


def calculate_target_test(
    mfe_values: list[str | None] | tuple[str | None, ...],
    target_r: str,
) -> TargetTest | None:
    """Calculate the workbook's optimistic MFE-frequency target estimate.

    The denominator includes only trades with recorded numeric MFE R >= 0.
    A target is reached when MFE R >= target. This does not establish whether
    the target occurred before a stop or exit.
    """
    target = _decimal(target_r, "Target R")
    if target <= 0:
        raise ValueError("Target R must be greater than zero.")

    eligible = [
        _decimal(value, "MFE R")
        for value in mfe_values
        if value is not None
    ]
    eligible = [value for value in eligible if value >= 0]
    if not eligible:
        return None

    reached_count = sum(value >= target for value in eligible)
    eligible_count = len(eligible)
    probability = Decimal(reached_count) / Decimal(eligible_count)
    expectancy = (
        probability * target
        - (Decimal("1") - probability)
    )
    return TargetTest(
        target_r=target,
        eligible_count=eligible_count,
        reached_count=reached_count,
        reach_probability=probability,
        estimated_expectancy_r=expectancy,
    )
