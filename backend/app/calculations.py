"""Pure Decimal calculations for a single closed Trade.

This module deliberately has no database, ORM, API, or presentation dependencies.
It implements only the source-workbook R-only and Currency P/L formulas.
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
