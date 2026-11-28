"""Pure Decimal calculations for Trades and filtered aggregate populations.

This module deliberately has no database, ORM, API, or presentation dependencies.
It implements source-workbook P/L, excursion, adherence, equity, and aggregate formulas.
"""
from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from decimal import ROUND_FLOOR, Decimal, InvalidOperation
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
class EquityCurvePoint:
    """Ordered filtered equity, drawdown, and signed streak for one Trade row."""

    equity: Decimal
    peak_equity: Decimal
    drawdown: Decimal
    drawdown_pct: Decimal
    streak: int


def calculate_equity_curve(
    *,
    net_pl_values: list[str | None] | tuple[str | None, ...],
    included: list[bool] | tuple[bool, ...],
    starting_balance: str,
) -> tuple[EquityCurvePoint, ...]:
    """Calculate workbook-ordered equity, peak, drawdown, and streak values.

    Inputs must be in Trade Log sequence order. Only included rows add net P/L
    and advance the streak. Excluded rows carry forward the prior equity, peak,
    drawdown, and streak. A break-even included Trade resets the streak to zero.
    Positive streaks represent consecutive wins; negative streaks represent
    consecutive losses. All arithmetic remains unrounded.
    """
    if not isinstance(net_pl_values, list | tuple):
        raise ValueError("Net P/L values must be a list or tuple.")
    if not isinstance(included, list | tuple):
        raise ValueError("Inclusion flags must be a list or tuple.")
    if len(net_pl_values) != len(included):
        raise ValueError("Net P/L values and inclusion flags must have equal lengths.")
    if any(type(flag) is not bool for flag in included):
        raise ValueError("Every inclusion flag must be a boolean.")

    balance = _decimal(starting_balance, "Starting balance")
    if balance <= 0:
        raise ValueError("Starting balance must be greater than zero.")

    equity = balance
    peak = balance
    streak = 0
    points: list[EquityCurvePoint] = []

    for value, is_included in zip(net_pl_values, included, strict=True):
        if is_included:
            if value is None:
                raise ValueError("Included Trades must have a net P/L value.")
            net_pl = _decimal(value, "Net P/L")
            equity += net_pl
            if net_pl > 0:
                streak = streak + 1 if streak > 0 else 1
            elif net_pl < 0:
                streak = streak - 1 if streak < 0 else -1
            else:
                streak = 0

        peak = max(peak, equity)
        drawdown = equity - peak
        drawdown_pct = drawdown / peak if peak != 0 else Decimal("0")
        points.append(EquityCurvePoint(
            equity=equity,
            peak_equity=peak,
            drawdown=drawdown,
            drawdown_pct=drawdown_pct,
            streak=streak,
        ))

    return tuple(points)


@dataclass(frozen=True)
class CumulativeRPoint:
    """One persisted-sequence point on the cumulative realized-R curve."""

    trade_index: int
    cumulative_r: Decimal
    peak_r: Decimal
    drawdown_r: Decimal


@dataclass(frozen=True)
class CumulativeRCurve:
    """Cumulative-R points and their peak / maximum drawdown summary."""

    points: tuple[CumulativeRPoint, ...]
    peak_r: Decimal
    max_drawdown_r: Decimal


@dataclass(frozen=True)
class DailyRPoint:
    """One date-grouped daily realized-R total."""

    trade_date: str
    net_r: Decimal
    trade_count: int


def calculate_cumulative_r_curve(
    r_values: list[Decimal] | tuple[Decimal, ...],
) -> CumulativeRCurve:
    """Build a zero-based cumulative-R curve in the supplied Trade order.

    The caller supplies only the combined-filter, all-statistics-eligible
    population in persisted sequence order. Running peak begins at zero;
    drawdown is cumulative R minus that peak and is therefore non-positive.
    """
    if not isinstance(r_values, list | tuple):
        raise ValueError("R values must be a list or tuple.")
    if any(
        type(value) is not Decimal or not value.is_finite()
        for value in r_values
    ):
        raise ValueError("Every R value must be a finite Decimal.")

    cumulative = Decimal("0")
    peak = Decimal("0")
    worst_drawdown = Decimal("0")
    points: list[CumulativeRPoint] = []
    for index, value in enumerate(r_values, start=1):
        cumulative += value
        peak = max(peak, cumulative)
        drawdown = cumulative - peak
        worst_drawdown = min(worst_drawdown, drawdown)
        points.append(CumulativeRPoint(
            trade_index=index,
            cumulative_r=cumulative,
            peak_r=peak,
            drawdown_r=drawdown,
        ))
    return CumulativeRCurve(
        points=tuple(points),
        peak_r=peak,
        max_drawdown_r=abs(worst_drawdown),
    )


def calculate_daily_r_series(
    trades: list[tuple[str, str]] | tuple[tuple[str, str], ...],
) -> tuple[DailyRPoint, ...]:
    """Aggregate eligible realized R by date-only Trade date, ascending.

    Each input is a (canonical ISO date, Decimal-string R) pair. Zero-R Trades
    remain in the date's count and dates with only zero-R Trades are retained.
    """
    if not isinstance(trades, list | tuple):
        raise ValueError("Daily-R Trades must be a list or tuple.")
    grouped: dict[str, tuple[Decimal, int]] = {}
    for trade in trades:
        if not isinstance(trade, tuple) or len(trade) != 2:
            raise ValueError("Each daily-R Trade must be a date/R pair.")
        trade_date_value, r_value = trade
        if not isinstance(trade_date_value, str):
            raise ValueError("Daily-R Trade dates must be ISO strings.")
        try:
            parsed_date = date.fromisoformat(trade_date_value)
        except ValueError:
            raise ValueError("Daily-R Trade dates must use YYYY-MM-DD.") from None
        if parsed_date.isoformat() != trade_date_value:
            raise ValueError(
                "Daily-R Trade dates must use canonical YYYY-MM-DD format."
            )
        r_multiple = _decimal(r_value, "R multiple")
        total, count = grouped.get(trade_date_value, (Decimal("0"), 0))
        grouped[trade_date_value] = (total + r_multiple, count + 1)

    return tuple(
        DailyRPoint(trade_date=day, net_r=grouped[day][0], trade_count=grouped[day][1])
        for day in sorted(grouped)
    )


def calculate_monthly_r_calendar(
    trades: list[tuple[str, str]] | tuple[tuple[str, str], ...],
) -> list[dict[str, object]]:
    """Aggregate eligible Trade R by local trade date and Sunday-first month week.

    Each input is a (date-only ISO string, realized-R decimal string) pair.
    The caller supplies the already-filtered, statistically eligible population.
    Daily and calendar-week totals are returned as exact Decimal values; display
    formatting and empty calendar cells belong to the frontend.
    """
    if not isinstance(trades, list | tuple):
        raise ValueError("Monthly calendar Trades must be a list or tuple.")

    Aggregate = dict[str, Decimal | int]
    grouped: dict[str, dict[str, dict[str, Aggregate] | dict[int, Aggregate]]] = {}
    for trade in trades:
        if not isinstance(trade, tuple) or len(trade) != 2:
            raise ValueError("Each monthly calendar Trade must be a date/R pair.")
        trade_date_value, r_value = trade
        if not isinstance(trade_date_value, str):
            raise ValueError("Monthly calendar Trade dates must be ISO strings.")
        try:
            trade_date = date.fromisoformat(trade_date_value)
        except ValueError:
            raise ValueError("Monthly calendar Trade dates must use YYYY-MM-DD.") from None
        if trade_date.isoformat() != trade_date_value:
            raise ValueError("Monthly calendar Trade dates must use YYYY-MM-DD.")
        r_multiple = _decimal(r_value, "Realized R")
        month_key = trade_date.strftime("%Y-%m")
        month = grouped.setdefault(month_key, {"days": {}, "weeks": {}})
        days = month["days"]
        weeks = month["weeks"]
        if not isinstance(days, dict) or not isinstance(weeks, dict):
            raise RuntimeError("Monthly calendar aggregation state is invalid.")

        day_key = trade_date.isoformat()
        day = days.setdefault(day_key, {"net_r": Decimal("0"), "trade_count": 0})
        day["net_r"] = day["net_r"] + r_multiple
        day["trade_count"] = day["trade_count"] + 1

        first_day = date(trade_date.year, trade_date.month, 1)
        sunday_offset = (first_day.weekday() + 1) % 7
        week_index = (sunday_offset + trade_date.day - 1) // 7
        week = weeks.setdefault(week_index, {"net_r": Decimal("0"), "trade_count": 0})
        week["net_r"] = week["net_r"] + r_multiple
        week["trade_count"] = week["trade_count"] + 1

    result: list[dict[str, object]] = []
    for month_key, month in sorted(grouped.items()):
        days = month["days"]
        weeks = month["weeks"]
        if not isinstance(days, dict) or not isinstance(weeks, dict):
            raise RuntimeError("Monthly calendar aggregation state is invalid.")
        result.append({
            "month": month_key,
            "days": [
                {"date": day_key, **values}
                for day_key, values in sorted(days.items())
            ],
            "weeks": [
                {"week_index": week_index, **weeks[week_index]}
                for week_index in sorted(weeks)
            ],
        })
    return result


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


DEFAULT_TARGET_RS = (
    Decimal("1"),
    Decimal("1.5"),
    Decimal("2"),
    Decimal("3"),
    Decimal("4"),
)


def generate_target_ladder(
    mfe_values: list[str | None] | tuple[str | None, ...],
) -> tuple[Decimal, ...]:
    """Return workbook defaults plus whole-R targets through the highest MFE."""
    if not isinstance(mfe_values, list | tuple):
        raise ValueError("MFE values must be a list or tuple.")

    eligible = []
    for value in mfe_values:
        if value is None:
            continue
        mfe = _decimal(value, "MFE R")
        if mfe >= 0:
            eligible.append(mfe)

    targets = set(DEFAULT_TARGET_RS)
    if eligible:
        highest_whole_target = int(
            max(eligible).to_integral_value(rounding=ROUND_FLOOR)
        )
        targets.update(Decimal(value) for value in range(5, highest_whole_target + 1))
    return tuple(sorted(targets))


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


@dataclass(frozen=True)
class TradeRiskRewardInput:
    """One eligible Trade's realized and recorded excursion values in R."""

    net_pl: Decimal
    r_multiple: Decimal
    mae_r: Decimal | None
    mfe_r: Decimal | None
    capture_pct: Decimal | None


@dataclass(frozen=True)
class TradeRiskRewardMetrics:
    """Workbook risk/reward diagnostics for an already-filtered population."""

    average_winner_r: Decimal
    average_loser_r: Decimal
    realized_reward_risk: Decimal | None
    average_mae_winners: Decimal | None
    average_mae_losers: Decimal | None
    average_mfe_winners: Decimal | None
    average_mfe_losers: Decimal | None
    winner_capture_pct: Decimal | None
    losers_mfe_at_least_1r_pct: Decimal | None
    winners_mae_at_least_half_r_pct: Decimal | None
    trades_with_both_excursions: int
    eligible_trade_count: int


def calculate_trade_risk_reward(
    trades: list[TradeRiskRewardInput] | tuple[TradeRiskRewardInput, ...],
) -> TradeRiskRewardMetrics:
    """Calculate the workbook's risk/reward and excursion diagnostics.

    The caller supplies only the already-eligible, fully filtered population.
    Excursion averages use only Trades with the corresponding recorded value.
    Threshold percentages use the workbook's recorded-excursion denominators;
    no event-order inference is made.
    """
    if not isinstance(trades, list | tuple):
        raise ValueError("Trades must be a list or tuple.")
    if any(not isinstance(item, TradeRiskRewardInput) for item in trades):
        raise ValueError("Every risk/reward row must be a TradeRiskRewardInput.")
    if any(
        type(value) is not Decimal or not value.is_finite()
        for item in trades
        for value in (item.net_pl, item.r_multiple)
    ):
        raise ValueError("Net P/L and R multiple must be finite Decimal values.")
    if any(
        value is not None and (type(value) is not Decimal or not value.is_finite())
        for item in trades
        for value in (item.mae_r, item.mfe_r, item.capture_pct)
    ):
        raise ValueError("Excursion values must be finite Decimals or None.")
    if any(
        value is not None and value < 0
        for item in trades
        for value in (item.mae_r, item.mfe_r)
    ):
        raise ValueError("MAE and MFE R values must not be negative.")

    winners = [item for item in trades if item.net_pl > 0]
    losers = [item for item in trades if item.net_pl < 0]
    average_winner_r = (
        sum((item.r_multiple for item in winners), Decimal("0")) / len(winners)
        if winners else Decimal("0")
    )
    average_loser_r = (
        sum((item.r_multiple for item in losers), Decimal("0")) / len(losers)
        if losers else Decimal("0")
    )
    realized_reward_risk = (
        None if average_loser_r == 0
        else average_winner_r / abs(average_loser_r)
    )

    def mean(values: list[Decimal]) -> Decimal | None:
        return None if not values else sum(values, Decimal("0")) / len(values)

    winner_mae = [item.mae_r for item in winners if item.mae_r is not None]
    loser_mae = [item.mae_r for item in losers if item.mae_r is not None]
    winner_mfe = [item.mfe_r for item in winners if item.mfe_r is not None]
    loser_mfe = [item.mfe_r for item in losers if item.mfe_r is not None]
    winner_capture = [
        item.capture_pct for item in winners if item.capture_pct is not None
    ]
    loser_mfe_denominator = [value for value in loser_mfe if value >= 0]
    winner_mae_denominator = [value for value in winner_mae if value >= 0]
    losers_mfe_at_least_1r_pct = (
        None if not loser_mfe_denominator
        else Decimal(sum(value >= 1 for value in loser_mfe_denominator))
        / Decimal(len(loser_mfe_denominator))
    )
    winners_mae_at_least_half_r_pct = (
        None if not winner_mae_denominator
        else Decimal(
            sum(value >= Decimal("0.5") for value in winner_mae_denominator)
        ) / Decimal(len(winner_mae_denominator))
    )

    return TradeRiskRewardMetrics(
        average_winner_r=average_winner_r,
        average_loser_r=average_loser_r,
        realized_reward_risk=realized_reward_risk,
        average_mae_winners=mean(winner_mae),
        average_mae_losers=mean(loser_mae),
        average_mfe_winners=mean(winner_mfe),
        average_mfe_losers=mean(loser_mfe),
        winner_capture_pct=mean(winner_capture),
        losers_mfe_at_least_1r_pct=losers_mfe_at_least_1r_pct,
        winners_mae_at_least_half_r_pct=winners_mae_at_least_half_r_pct,
        trades_with_both_excursions=sum(
            item.mae_r is not None and item.mfe_r is not None for item in trades
        ),
        eligible_trade_count=len(trades),
    )


@dataclass(frozen=True)
class PlaybookConceptRule:
    """Current selected Playbook–Concept rule and its archive interval."""

    concept_id: str
    role: str
    archived_at: str | None = None


@dataclass(frozen=True)
class PlaybookAdherence:
    """Workbook-derived adherence and plan-followed outputs for one Trade."""

    rules_required: int
    rules_met: int
    rule_adherence: Decimal | None
    veto_count: int
    extra_concept_count: int
    plan_followed: bool


def _timestamp(value: str, field: str) -> datetime:
    if not isinstance(value, str):
        raise ValueError(f"{field} must be an ISO-8601 timestamp string.")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise ValueError(f"{field} must be a valid ISO-8601 timestamp.") from None
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ValueError(f"{field} must include a timezone offset.")
    return parsed.astimezone(UTC)


def calculate_playbook_adherence(
    *,
    selected_concepts: tuple[PlaybookConceptRule, ...] | list[PlaybookConceptRule],
    present_concept_ids: set[str] | frozenset[str],
    mistake_tag: str | None,
    follow_threshold: str,
    trade_created_at: str,
) -> PlaybookAdherence:
    """Calculate workbook adherence, veto, extra-tag, and plan-followed values.

    REQUIRED concepts each count once. All selected ANY_OF concepts form one
    rule. TAG concepts do not affect adherence. Present selected VETO concepts
    block plan-followed. Concepts archived at or before Trade creation are
    excluded from that Trade's active rule set (D-033); historical Trades
    created before the archive timestamp retain the relationship. Restoring a
    Concept clears archived_at, so the current relationship participates again.
    """
    if not isinstance(selected_concepts, list | tuple):
        raise ValueError("Selected Playbook concepts must be a list or tuple.")
    if not isinstance(present_concept_ids, set | frozenset) or any(
        not isinstance(item, str) or not item for item in present_concept_ids
    ):
        raise ValueError("Present Concept IDs must be a set of non-empty strings.")
    if mistake_tag is not None and not isinstance(mistake_tag, str):
        raise ValueError("Mistake tag must be a string or None.")

    threshold = _decimal(follow_threshold, "Plan-followed threshold")
    if threshold < 0 or threshold > 1:
        raise ValueError("Plan-followed threshold must be between 0 and 1.")
    created_at = _timestamp(trade_created_at, "Trade created_at")

    if any(not isinstance(item, PlaybookConceptRule) for item in selected_concepts):
        raise ValueError("Selected Playbook concepts must use PlaybookConceptRule values.")
    all_ids = [item.concept_id for item in selected_concepts]
    if any(not isinstance(item, str) or not item for item in all_ids):
        raise ValueError("Selected Concept IDs must be non-empty strings.")
    if len(all_ids) != len(set(all_ids)):
        raise ValueError("Selected Playbook Concept IDs must be unique.")

    allowed_roles = {"REQUIRED", "ANY_OF", "TAG", "VETO"}
    active_rules = []
    for item in selected_concepts:
        if item.role not in allowed_roles:
            raise ValueError(f"Unsupported Concept role: {item.role}.")
        if item.archived_at is not None:
            archived_at = _timestamp(item.archived_at, "Concept archived_at")
            if created_at >= archived_at:
                continue
        active_rules.append(item)

    required = [item for item in active_rules if item.role == "REQUIRED"]
    any_of = [item for item in active_rules if item.role == "ANY_OF"]
    veto = [item for item in active_rules if item.role == "VETO"]

    any_of_met = bool(any(item.concept_id in present_concept_ids for item in any_of))
    rules_required = len(required) + int(bool(any_of))
    rules_met = sum(item.concept_id in present_concept_ids for item in required)
    rules_met += int(any_of_met)
    veto_count = sum(item.concept_id in present_concept_ids for item in veto)
    selected_ids = {item.concept_id for item in selected_concepts}
    extra_count = len(present_concept_ids - selected_ids)

    adherence = (
        None if rules_required == 0
        else Decimal(rules_met) / Decimal(rules_required)
    )
    no_mistake = mistake_tag is None or mistake_tag in {"", "None"}
    plan_followed = (
        adherence is not None
        and adherence >= threshold
        and veto_count == 0
        and no_mistake
    )
    return PlaybookAdherence(
        rules_required=rules_required,
        rules_met=rules_met,
        rule_adherence=adherence,
        veto_count=veto_count,
        extra_concept_count=extra_count,
        plan_followed=plan_followed,
    )



@dataclass(frozen=True)
class TradeAggregateInput:
    """One eligible, fully filtered Trade in persisted Trade Log order."""

    trade_date: str
    net_pl: Decimal
    r_multiple: Decimal


@dataclass(frozen=True)
class TradeAggregateMetrics:
    """Unrounded aggregate metrics for one already-filtered Trade population."""

    trade_count: int
    wins: int
    losses: int
    breakeven: int
    win_rate: Decimal | None
    gross_profit: Decimal
    gross_loss: Decimal
    profit_factor: Decimal | Literal["no losses", "–"]
    net_pl: Decimal
    net_r: Decimal
    average_net_pl: Decimal | None
    average_win_pl: Decimal
    average_loss_pl: Decimal
    payoff_ratio: Decimal | Literal["–"]
    expectancy_pl: Decimal | None
    largest_win: Decimal
    largest_loss: Decimal
    loss_rate: Decimal
    average_r: Decimal | None
    standard_deviation_r: Decimal
    t_stat: Decimal
    sample_vs_minimum: str
    sample_size_ok: bool
    return_on_starting_balance: Decimal
    days_traded: int
    winning_days: int
    daily_win_rate: Decimal | None
    current_equity: Decimal
    peak_equity: Decimal
    current_drawdown: Decimal
    current_drawdown_pct: Decimal
    max_drawdown: Decimal
    max_drawdown_pct: Decimal
    recovery_factor: Decimal | None


def calculate_trade_aggregates(
    trades: list[TradeAggregateInput] | tuple[TradeAggregateInput, ...],
    *,
    starting_balance: str,
    min_sample: int = 30,
) -> TradeAggregateMetrics:
    """Aggregate an already-eligible, fully filtered population without rounding.

    The caller supplies only Trades that pass the complete Dashboard filter and
    Phase 06 statistical eligibility, in persisted Trade Log order. This
    function does not apply filters, sort rows, or infer eligibility.

    Trade outcomes and gross profit/loss are based on net P/L. Break-even Trades
    remain in the win-rate denominator but are not wins. Daily win rate counts
    days whose combined net P/L is positive. Recovery factor is unavailable
    when maximum drawdown is zero because its denominator is undefined.
    """
    if not isinstance(trades, list | tuple):
        raise ValueError("Trades must be a list or tuple.")
    if any(not isinstance(item, TradeAggregateInput) for item in trades):
        raise ValueError("Every aggregate row must be a TradeAggregateInput.")

    balance = _decimal(starting_balance, "Starting balance")
    if balance <= 0:
        raise ValueError("Starting balance must be greater than zero.")
    if type(min_sample) is not int or min_sample < 1:
        raise ValueError("Minimum sample must be a positive integer.")

    daily_net: dict[date, Decimal] = {}
    net_pl_values: list[str] = []
    wins = losses = breakeven = 0
    gross_profit = Decimal("0")
    gross_loss = Decimal("0")
    total_net_pl = Decimal("0")
    total_r = Decimal("0")
    r_values: list[Decimal] = []
    winning_net_values: list[Decimal] = []
    losing_net_values: list[Decimal] = []

    for trade in trades:
        if not isinstance(trade.trade_date, str):
            raise ValueError("Trade date must be a date-only ISO string.")
        try:
            parsed_date = date.fromisoformat(trade.trade_date)
        except ValueError:
            raise ValueError("Trade date must be a valid date-only ISO string.") from None
        if parsed_date.isoformat() != trade.trade_date:
            raise ValueError("Trade date must use canonical YYYY-MM-DD format.")
        if type(trade.net_pl) is not Decimal or not trade.net_pl.is_finite():
            raise ValueError("Net P/L must be a finite Decimal value.")
        if type(trade.r_multiple) is not Decimal or not trade.r_multiple.is_finite():
            raise ValueError("R multiple must be a finite Decimal value.")

        net_pl = trade.net_pl
        total_net_pl += net_pl
        total_r += trade.r_multiple
        r_values.append(trade.r_multiple)
        net_pl_values.append(str(net_pl))
        daily_net[parsed_date] = daily_net.get(parsed_date, Decimal("0")) + net_pl

        if net_pl > 0:
            wins += 1
            gross_profit += net_pl
            winning_net_values.append(net_pl)
        elif net_pl < 0:
            losses += 1
            gross_loss += abs(net_pl)
            losing_net_values.append(net_pl)
        else:
            breakeven += 1

    trade_count = len(trades)
    win_rate = (
        None if trade_count == 0
        else Decimal(wins) / Decimal(trade_count)
    )
    average_net_pl = (
        None if trade_count == 0
        else total_net_pl / Decimal(trade_count)
    )
    loss_rate = (
        Decimal("0") if trade_count == 0
        else Decimal(losses) / Decimal(trade_count)
    )
    average_win_pl = (
        Decimal("0") if not winning_net_values
        else sum(winning_net_values, Decimal("0")) / Decimal(wins)
    )
    average_loss_pl = (
        Decimal("0") if not losing_net_values
        else -sum(losing_net_values, Decimal("0")) / Decimal(losses)
    )
    # Algebraically equivalent to win% × average win − loss% × average loss,
    # but avoids repeating intermediate divisions and preserves the P/L cross-check.
    expectancy_pl = (
        None if trade_count == 0
        else (gross_profit - gross_loss) / Decimal(trade_count)
    )
    payoff_ratio: Decimal | Literal["–"] = (
        "–" if average_loss_pl == 0
        else average_win_pl / average_loss_pl
    )
    largest_win = max((item.net_pl for item in trades), default=Decimal("0"))
    largest_loss = min((item.net_pl for item in trades), default=Decimal("0"))
    average_r = (
        None if trade_count == 0
        else total_r / Decimal(trade_count)
    )
    if trade_count < 2:
        standard_deviation_r = Decimal("0")
    else:
        mean_r = total_r / Decimal(trade_count)
        sample_variance = sum(
            ((value - mean_r) ** 2 for value in r_values), Decimal("0")
        ) / Decimal(trade_count - 1)
        standard_deviation_r = sample_variance.sqrt()
    t_stat = (
        Decimal("0")
        if trade_count < 2 or standard_deviation_r == 0
        else average_r / (standard_deviation_r / Decimal(trade_count).sqrt())
    )
    if gross_loss > 0:
        profit_factor: Decimal | Literal["no losses", "–"] = (
            gross_profit / gross_loss
        )
    elif gross_profit > 0:
        profit_factor = "no losses"
    else:
        profit_factor = "–"

    days_traded = len(daily_net)
    winning_days = sum(value > 0 for value in daily_net.values())
    daily_win_rate = (
        None if days_traded == 0
        else Decimal(winning_days) / Decimal(days_traded)
    )

    curve = calculate_equity_curve(
        net_pl_values=net_pl_values,
        included=[True] * trade_count,
        starting_balance=starting_balance,
    )
    if curve:
        last_point = curve[-1]
        current_equity = last_point.equity
        peak_equity = last_point.peak_equity
        current_drawdown = last_point.drawdown
        current_drawdown_pct = last_point.drawdown_pct
        max_drawdown = max(
            (max(-point.drawdown, Decimal("0")) for point in curve),
            default=Decimal("0"),
        )
        max_drawdown_pct = max(
            (max(-point.drawdown_pct, Decimal("0")) for point in curve),
            default=Decimal("0"),
        )
    else:
        current_equity = peak_equity = balance
        current_drawdown = current_drawdown_pct = Decimal("0")
        max_drawdown = max_drawdown_pct = Decimal("0")

    recovery_factor = (
        None if max_drawdown == 0
        else total_net_pl / max_drawdown
    )
    return TradeAggregateMetrics(
        trade_count=trade_count,
        wins=wins,
        losses=losses,
        breakeven=breakeven,
        win_rate=win_rate,
        gross_profit=gross_profit,
        gross_loss=gross_loss,
        profit_factor=profit_factor,
        net_pl=total_net_pl,
        net_r=total_r,
        average_net_pl=average_net_pl,
        average_win_pl=average_win_pl,
        average_loss_pl=average_loss_pl,
        payoff_ratio=payoff_ratio,
        expectancy_pl=expectancy_pl,
        largest_win=largest_win,
        largest_loss=largest_loss,
        loss_rate=loss_rate,
        average_r=average_r,
        standard_deviation_r=standard_deviation_r,
        t_stat=t_stat,
        sample_vs_minimum=f"{trade_count} / {min_sample}",
        sample_size_ok=trade_count >= min_sample,
        return_on_starting_balance=total_net_pl / balance,
        days_traded=days_traded,
        winning_days=winning_days,
        daily_win_rate=daily_win_rate,
        current_equity=current_equity,
        peak_equity=peak_equity,
        current_drawdown=current_drawdown,
        current_drawdown_pct=current_drawdown_pct,
        max_drawdown=max_drawdown,
        max_drawdown_pct=max_drawdown_pct,
        recovery_factor=recovery_factor,
    )


def calculate_dashboard_verdict(
    metrics: TradeAggregateMetrics,
    *,
    min_sample: int,
) -> dict[str, str]:
    """Return the Edge Ledger verdict labels using workbook-compatible metrics.

    Dashboard t-stat uses the source workbook's signed numeric-zero behavior.
    A positive average R means its t-stat is non-negative; >= 2 is displayed as
    a rule-of-thumb indicator only, not proof of a genuine edge (D-018).
    """
    if not isinstance(metrics, TradeAggregateMetrics):
        raise ValueError("Dashboard verdict requires TradeAggregateMetrics.")
    if type(min_sample) is not int or min_sample < 1:
        raise ValueError("Minimum sample must be a positive integer.")

    if metrics.trade_count == 0:
        return {
            "code": "NO_TRADES",
            "label": "No trades yet",
            "detail": "Log a trade to start",
        }
    if metrics.trade_count < min_sample:
        return {
            "code": "TOO_EARLY",
            "label": "Too early to judge",
            "detail": f"{metrics.trade_count} of {min_sample} trades logged",
        }

    positive_profit_factor = (
        metrics.profit_factor == "no losses"
        or (
            isinstance(metrics.profit_factor, Decimal)
            and metrics.profit_factor > 1
        )
    )
    positive_edge = (
        metrics.average_r is not None
        and metrics.average_r > 0
        and positive_profit_factor
    )
    if not positive_edge:
        return {
            "code": "NO_EDGE",
            "label": "No edge so far",
            "detail": (
                "expectancy unavailable"
                if metrics.average_r is None
                else f"expectancy {format(metrics.average_r, '+f')}R"
            ),
        }
    if metrics.t_stat >= 2:
        return {
            "code": "POSITIVE_SIGNIFICANT",
            "label": "Positive edge, significant",
            "detail": (
                f"t-stat {format(metrics.t_stat, 'f')} "
                "(2.0 is a rule-of-thumb threshold, not proof)"
            ),
        }
    return {
        "code": "POSITIVE_NOT_SIGNIFICANT",
        "label": "Positive, not yet significant",
        "detail": (
            f"t-stat {format(metrics.t_stat, 'f')}, needs 2.0 "
            "(rule-of-thumb only)"
        ),
    }


def calculate_dashboard_expectancy(
    metrics: TradeAggregateMetrics,
    risk_reward: TradeRiskRewardMetrics,
) -> dict[str, Decimal | None]:
    """Calculate the Edge Ledger expectancy card's supporting R values."""
    if not isinstance(metrics, TradeAggregateMetrics):
        raise ValueError("Expectancy requires TradeAggregateMetrics.")
    if not isinstance(risk_reward, TradeRiskRewardMetrics):
        raise ValueError("Expectancy requires TradeRiskRewardMetrics.")
    if risk_reward.eligible_trade_count != metrics.trade_count:
        raise ValueError(
            "Expectancy inputs must use the same eligible Trade population."
        )
    if (
        metrics.trade_count == 0
        or metrics.average_r is None
        or metrics.win_rate is None
    ):
        return {
            "expectancy_r": None,
            "winners_add_r": None,
            "losers_take_r": None,
            "next_100_trades_r": None,
            "break_even_win_rate": None,
        }

    average_winner = risk_reward.average_winner_r
    average_loser_magnitude = abs(risk_reward.average_loser_r)
    reward_total = average_winner + average_loser_magnitude
    return {
        "expectancy_r": metrics.average_r,
        "winners_add_r": metrics.win_rate * average_winner,
        "losers_take_r": metrics.loss_rate * average_loser_magnitude,
        "next_100_trades_r": metrics.average_r * Decimal("100"),
        "break_even_win_rate": (
            None if reward_total == 0 else average_loser_magnitude / reward_total
        ),
    }


@dataclass(frozen=True)
class DashboardComparisonTrade:
    """One eligible Trade in a date-range-only Dashboard comparison population."""

    playbook_id: str
    phase: str | None
    status: str
    net_pl: Decimal
    r_multiple: Decimal
    adherence: Decimal | None


@dataclass(frozen=True)
class DashboardComparisonPlaybook:
    """Playbook identity and archive state for a dynamic comparison row."""

    id: str
    name: str
    is_archived: bool


def calculate_dashboard_date_comparisons(
    trades: list[DashboardComparisonTrade] | tuple[DashboardComparisonTrade, ...],
    playbooks: (
        list[DashboardComparisonPlaybook]
        | tuple[DashboardComparisonPlaybook, ...]
    ),
    *,
    min_playbook_sample: int = 30,
    min_breakdown_sample: int = 10,
) -> dict[str, list[dict[str, object]]]:
    """Calculate the workbook's date-range-only Playbook, Phase, and Status tables.

    The caller supplies only Trades that pass Phase 06 all-statistics eligibility
    and the inclusive date range. No Playbook, Phase, or Status Dashboard filter
    is applied to this population.
    """
    if not isinstance(trades, list | tuple) or any(
        not isinstance(item, DashboardComparisonTrade) for item in trades
    ):
        raise ValueError("Trades must be a list or tuple of comparison rows.")
    if not isinstance(playbooks, list | tuple) or any(
        not isinstance(item, DashboardComparisonPlaybook) for item in playbooks
    ):
        raise ValueError("Playbooks must be a list or tuple of Playbook references.")
    for value, label in (
        (min_playbook_sample, "Minimum Playbook sample"),
        (min_breakdown_sample, "Minimum breakdown sample"),
    ):
        if type(value) is not int or value < 1:
            raise ValueError(f"{label} must be a positive integer.")

    playbook_ids = [item.id for item in playbooks]
    if (
        any(not value for value in playbook_ids)
        or len(set(playbook_ids)) != len(playbook_ids)
    ):
        raise ValueError("Playbook IDs must be non-empty and unique.")
    if any(not item.name for item in playbooks):
        raise ValueError("Playbook names must be non-empty.")
    if any(type(item.is_archived) is not bool for item in playbooks):
        raise ValueError("Playbook archive state must be boolean.")

    known_playbook_ids = set(playbook_ids)
    for item in trades:
        if item.playbook_id not in known_playbook_ids:
            raise ValueError("Every comparison Trade must reference a known Playbook.")
        if item.phase not in {None, "BACKTEST", "FORWARD_TEST"}:
            raise ValueError(
                "Comparison Trade phase must be BACKTEST, FORWARD_TEST, or None."
            )
        if item.status not in {"TAKEN", "MISSED"}:
            raise ValueError("Comparison Trade status must be TAKEN or MISSED.")
        if type(item.net_pl) is not Decimal or not item.net_pl.is_finite():
            raise ValueError("Comparison net P/L must be a finite Decimal.")
        if type(item.r_multiple) is not Decimal or not item.r_multiple.is_finite():
            raise ValueError("Comparison R multiple must be a finite Decimal.")
        if item.adherence is not None and (
            type(item.adherence) is not Decimal
            or not item.adherence.is_finite()
            or item.adherence < 0
            or item.adherence > 1
        ):
            raise ValueError(
                "Comparison adherence must be a Decimal from 0 to 1 or None."
            )

    trades_by_playbook = {playbook_id: [] for playbook_id in playbook_ids}
    trades_by_phase = {"BACKTEST": [], "FORWARD_TEST": []}
    trades_by_status = {"TAKEN": [], "MISSED": []}
    for item in trades:
        trades_by_playbook[item.playbook_id].append(item)
        if item.phase is not None:
            trades_by_phase[item.phase].append(item)
        trades_by_status[item.status].append(item)

    def performance(rows: list[DashboardComparisonTrade]) -> dict[str, object]:
        count = len(rows)
        if count == 0:
            return {
                "trades": 0,
                "win_rate": None,
                "net_pl": None,
                "average_pl": None,
                "average_r": None,
                "profit_factor": None,
                "average_adherence": None,
            }
        wins = sum(item.net_pl > 0 for item in rows)
        net_pl = sum((item.net_pl for item in rows), Decimal("0"))
        gross_profit = sum(
            (item.net_pl for item in rows if item.net_pl > 0), Decimal("0")
        )
        gross_loss = -sum(
            (item.net_pl for item in rows if item.net_pl < 0), Decimal("0")
        )
        if gross_loss > 0:
            profit_factor: Decimal | str = gross_profit / gross_loss
        elif gross_profit > 0:
            profit_factor = "no losses"
        else:
            profit_factor = "–"
        adherence_values = [
            item.adherence for item in rows if item.adherence is not None
        ]
        return {
            "trades": count,
            "win_rate": Decimal(wins) / Decimal(count),
            "net_pl": net_pl,
            "average_pl": net_pl / Decimal(count),
            "average_r": sum(
                (item.r_multiple for item in rows), Decimal("0")
            ) / Decimal(count),
            "profit_factor": profit_factor,
            "average_adherence": (
                None if not adherence_values else sum(
                    adherence_values, Decimal("0")
                ) / Decimal(len(adherence_values))
            ),
        }

    def t_statistic(rows: list[DashboardComparisonTrade]) -> Decimal | None:
        count = len(rows)
        if count < 3:
            return None
        mean_r = sum(
            (item.r_multiple for item in rows), Decimal("0")
        ) / Decimal(count)
        squared_sum = sum(
            (item.r_multiple * item.r_multiple for item in rows), Decimal("0")
        )
        variance = max(
            Decimal("0"),
            (squared_sum - Decimal(count) * mean_r * mean_r)
            / Decimal(count - 1),
        )
        if variance == 0:
            return None
        return mean_r / (variance.sqrt() / Decimal(count).sqrt())

    def playbook_row(
        playbook: DashboardComparisonPlaybook,
    ) -> dict[str, object]:
        rows = trades_by_playbook[playbook.id]
        metrics = performance(rows)
        count = len(rows)
        t_stat = t_statistic(rows)
        if count == 0:
            verdict = "No trades yet"
        elif count < min_playbook_sample:
            verdict = f"Too early ({count}/{min_playbook_sample} trades)"
        else:
            profit_factor = metrics["profit_factor"]
            positive_edge = (
                metrics["average_r"] > 0
                and (
                    isinstance(profit_factor, str)
                    or profit_factor > 1
                )
            )
            if not positive_edge:
                verdict = "No edge / negative"
            elif t_stat is not None and t_stat >= 2:
                verdict = "Positive edge – significant"
            else:
                verdict = "Positive, not yet significant"
        return {
            "playbook_id": playbook.id,
            "name": playbook.name,
            "is_archived": playbook.is_archived,
            **metrics,
            "t_stat": t_stat,
            "verdict": verdict,
        }

    def categorical_row(
        key: str,
        value: str,
        rows: list[DashboardComparisonTrade],
    ) -> dict[str, object]:
        count = len(rows)
        return {
            key: value,
            **performance(rows),
            "flag": (
                "low sample"
                if 0 < count < min_breakdown_sample else None
            ),
        }

    return {
        "playbooks": [playbook_row(item) for item in playbooks],
        "phases": [
            categorical_row(
                "phase",
                phase,
                trades_by_phase[phase],
            )
            for phase in ("BACKTEST", "FORWARD_TEST")
        ],
        "statuses": [
            categorical_row(
                "status",
                status,
                trades_by_status[status],
            )
            for status in ("TAKEN", "MISSED")
        ],
    }


def calculate_execution_behavior(
    trades: list[Mapping[str, object]] | tuple[Mapping[str, object], ...],
    *,
    mistake_tags: list[str] | tuple[str, ...],
    max_trades_day: int,
    max_trades_week: int,
    adherence_target: str = "0.7",
    min_trades_breakdown: int = 10,
    losing_streak_alert: int = 3,
) -> dict[str, object]:
    """Calculate Dashboard rows 36–68 for an already-filtered eligible population.

    Trade mappings must be in persisted sequence order and contain date,
    net_pl, r_multiple, adherence, plan_followed, veto_count, evidence_count,
    phase, and mistake_tag. Missing adherence/plan state stays unavailable.
    """
    if not isinstance(trades, list | tuple) or any(
        not isinstance(item, Mapping) for item in trades
    ):
        raise ValueError("Trades must be a list or tuple of mappings.")
    if type(max_trades_day) is not int or max_trades_day < 1:
        raise ValueError("Maximum trades per day must be a positive integer.")
    if type(max_trades_week) is not int or max_trades_week < 1:
        raise ValueError("Maximum trades per week must be a positive integer.")
    if type(min_trades_breakdown) is not int or min_trades_breakdown < 1:
        raise ValueError("Minimum breakdown trades must be a positive integer.")
    if type(losing_streak_alert) is not int or losing_streak_alert < 1:
        raise ValueError("Losing-streak alert threshold must be a positive integer.")
    target = _decimal(adherence_target, "Adherence target")
    if target < 0 or target > 1:
        raise ValueError("Adherence target must be between 0 and 1.")
    if not isinstance(mistake_tags, list | tuple) or any(
        not isinstance(tag, str) or not tag for tag in mistake_tags
    ):
        raise ValueError("Mistake tags must be non-empty strings.")
    if len(set(mistake_tags)) != len(mistake_tags):
        raise ValueError("Mistake tags must be unique.")

    normalized = []
    for item in trades:
        trade_date = item.get("trade_date")
        if not isinstance(trade_date, str):
            raise ValueError("Eligible execution rows require an ISO trade date.")
        try:
            day = date.fromisoformat(trade_date)
        except ValueError:
            raise ValueError("Trade dates must use YYYY-MM-DD.") from None
        net = item.get("net_pl")
        r_value = item.get("r_multiple")
        if not isinstance(net, Decimal) or not net.is_finite():
            raise ValueError("Net P/L must be a finite Decimal.")
        if not isinstance(r_value, Decimal) or not r_value.is_finite():
            raise ValueError("R multiple must be a finite Decimal.")
        adherence = item.get("adherence")
        if adherence is not None and (
            not isinstance(adherence, Decimal) or not adherence.is_finite()
            or adherence < 0 or adherence > 1
        ):
            raise ValueError("Adherence must be a Decimal from 0 to 1 or None.")
        followed = item.get("plan_followed")
        if followed is not None and type(followed) is not bool:
            raise ValueError("Plan-followed must be a boolean or None.")
        normalized.append({
            "date": day, "net": net, "r": r_value, "adherence": adherence,
            "followed": followed, "veto": int(item.get("veto_count", 0)),
            "evidence": int(item.get("evidence_count", 0)),
            "phase": item.get("phase"), "tag": item.get("mistake_tag"),
        })

    def decimal_text(value: Decimal | None) -> str | None:
        return None if value is None else format(value, "f")

    def profit_factor(rows: list[dict]) -> str:
        gains = sum((r["net"] for r in rows if r["net"] > 0), Decimal("0"))
        losses = -sum((r["net"] for r in rows if r["net"] < 0), Decimal("0"))
        if losses == 0:
            return "no losses" if gains > 0 else "–"
        return format(gains / losses, "f")

    def performance(rows: list[dict]) -> dict[str, object]:
        count = len(rows)
        sample_flag = (
            "low sample" if 0 < count < min_trades_breakdown else None
        )
        if not count:
            return {
                "trades": 0, "win_rate": None, "net_pl": None,
                "average_pl": None, "average_r": None,
                "profit_factor": None, "average_adherence": None,
                "flag": None,
            }
        wins = sum(row["net"] > 0 for row in rows)
        adh = [row["adherence"] for row in rows if row["adherence"] is not None]
        net = sum((row["net"] for row in rows), Decimal("0"))
        return {
            "trades": count,
            "win_rate": format(Decimal(wins) / Decimal(count), "f"),
            "net_pl": format(net, "f"),
            "average_pl": format(net / Decimal(count), "f"),
            "average_r": format(
                sum((row["r"] for row in rows), Decimal("0")) / Decimal(count), "f"
            ),
            "profit_factor": profit_factor(rows),
            "average_adherence": (
                None if not adh else format(
                    sum(adh, Decimal("0")) / Decimal(len(adh)), "f"
                )
            ),
            "flag": sample_flag,
        }

    daily: dict[date, list[dict]] = {}
    weekly: dict[date, list[dict]] = {}
    for row in normalized:
        daily.setdefault(row["date"], []).append(row)
        week_start = row["date"] - timedelta(
            days=row["date"].weekday()
        )
        weekly.setdefault(week_start, []).append(row)

    day_nets = {
        day: sum((row["net"] for row in rows), Decimal("0"))
        for day, rows in daily.items()
    }
    streak = 0
    max_win = 0
    max_loss = 0
    for row in normalized:
        if row["net"] > 0:
            streak = streak + 1 if streak > 0 else 1
        elif row["net"] < 0:
            streak = streak - 1 if streak < 0 else -1
        else:
            streak = 0
        max_win = max(max_win, streak)
        max_loss = max(max_loss, -streak)

    followed_rows = [r for r in normalized if r["followed"] is True]
    not_followed_rows = [r for r in normalized if r["followed"] is False]
    bands = (
        ("100_PERCENT", lambda a: a >= Decimal("0.9999")),
        ("75_TO_99", lambda a: Decimal("0.75") <= a < Decimal("0.9999")),
        ("50_TO_74", lambda a: Decimal("0.5") <= a < Decimal("0.75")),
        ("BELOW_50", lambda a: a < Decimal("0.5")),
    )
    band_rows = {
        name: performance([
            r for r in normalized
            if r["adherence"] is not None and predicate(r["adherence"])
        ])
        for name, predicate in bands
    }
    tag_rows = {
        tag: performance([r for r in normalized if r["tag"] == tag])
        for tag in mistake_tags
    }
    count = len(normalized)
    mistake_tagged_count = sum(
        row["tag"] not in (None, "", "None") for row in normalized
    )
    full_evidence_count = sum(row["evidence"] >= 4 for row in normalized)
    day_count = len(daily)
    week_count = len(weekly)
    adherence_values = [
        row["adherence"] for row in normalized if row["adherence"] is not None
    ]
    average_adherence = (
        None if not adherence_values
        else sum(adherence_values, Decimal("0")) / Decimal(len(adherence_values))
    )
    return {
        "kpis": {
            "adherence_target": format(target, "f"),
            "below_adherence_target": (
                average_adherence is not None and average_adherence < target
            ),
            "average_rule_adherence": decimal_text(average_adherence),
            "plan_followed_rate": (
                None if count == 0 else format(
                    Decimal(len(followed_rows)) / Decimal(count), "f"
                )
            ),
            "plan_followed_count": len(followed_rows),
            "day_win_rate": (
                None if day_count == 0 else format(
                    Decimal(sum(value > 0 for value in day_nets.values()))
                    / Decimal(day_count), "f"
                )
            ),
            "max_win_streak": max_win,
            "max_loss_streak": max_loss,
            "days_traded": day_count,
            "weeks_traded": week_count,
            "average_trades_per_day": (
                None if day_count == 0 else format(
                    Decimal(count) / Decimal(day_count), "f"
                )
            ),
            "most_trades_in_one_day": max((len(v) for v in daily.values()), default=0),
            "most_trades_in_one_week": max(
                (len(v) for v in weekly.values()), default=0
            ),
            "days_over_daily_limit": sum(
                len(v) > max_trades_day for v in daily.values()
            ),
            "weeks_over_weekly_limit": sum(
                len(v) > max_trades_week for v in weekly.values()
            ),
            "best_day_net_pl": (
                decimal_text(max(day_nets.values())) if day_nets else None
            ),
            "worst_day_net_pl": (
                decimal_text(min(day_nets.values())) if day_nets else None
            ),
            "winning_days": sum(value > 0 for value in day_nets.values()),
            "losing_days": sum(value < 0 for value in day_nets.values()),
            "trades_with_mistake_tag": mistake_tagged_count,
            "mistake_tag_share": (
                "0" if count == 0 else format(
                    Decimal(mistake_tagged_count) / Decimal(count), "f"
                )
            ),
            "full_screenshot_evidence_trades": full_evidence_count,
            "full_screenshot_evidence_share": (
                None if count == 0 else format(
                    Decimal(full_evidence_count) / Decimal(count), "f"
                )
            ),
            "trades_with_veto": sum(r["veto"] > 0 for r in normalized),
            "backtest_trades": sum(r["phase"] == "BACKTEST" for r in normalized),
            "forward_test_trades": sum(
                r["phase"] == "FORWARD_TEST" for r in normalized
            ),
            "current_streak": streak,
            "losing_streak_alert": (
                streak < 0 and -streak >= losing_streak_alert
            ),
            "losing_streak_alert_threshold": losing_streak_alert,
        },
        "plan_followed_comparison": {
            "followed": performance(followed_rows),
            "not_followed": performance(not_followed_rows),
        },
        "adherence_bands": band_rows,
        "mistake_tag_performance": tag_rows,
    }


@dataclass(frozen=True)
class DashboardBreakdownTrade:
    """One eligible Trade for the combined-filter Dashboard breakdowns."""

    symbol_key: str
    direction: str
    trade_date: str
    entry_time: str | None
    time_of_day_eligible: bool
    net_pl: Decimal
    r_multiple: Decimal
    adherence: Decimal | None
    concept_ids: tuple[str, ...]


@dataclass(frozen=True)
class DashboardBreakdownInstrument:
    """Configured instrument identity and display label."""

    symbol_key: str
    symbol: str


@dataclass(frozen=True)
class DashboardBreakdownConcept:
    """Concept identity, label, role, and archive state."""

    id: str
    name: str
    role: str
    is_archived: bool


@dataclass(frozen=True)
class DashboardBreakdownSession:
    """Configured local-time session boundary."""

    id: str
    name: str
    start_hour: int


def calculate_dashboard_entity_breakdowns(
    trades: list[DashboardBreakdownTrade] | tuple[DashboardBreakdownTrade, ...],
    *,
    instruments: (
        list[DashboardBreakdownInstrument]
        | tuple[DashboardBreakdownInstrument, ...]
    ),
    concepts: list[DashboardBreakdownConcept] | tuple[DashboardBreakdownConcept, ...],
    sessions: list[DashboardBreakdownSession] | tuple[DashboardBreakdownSession, ...],
    min_breakdown_sample: int = 10,
) -> dict[str, list[dict[str, object]]]:
    """Calculate Dashboard instrument, direction, concept, and time breakdowns.

    The caller supplies the already combined date/Playbook/Phase/Status filter
    population after Phase 06 all-statistics eligibility. Session and entry-
    hour tables apply the narrower time-of-day eligibility flag; weekday
    grouping uses the date-only Trade date and does not require entry time.
    Session classification uses local entry hour and configured start hours.
    """
    for values, label, expected_type in (
        (trades, "Trades", DashboardBreakdownTrade),
        (instruments, "Instruments", DashboardBreakdownInstrument),
        (concepts, "Concepts", DashboardBreakdownConcept),
        (sessions, "Sessions", DashboardBreakdownSession),
    ):
        if not isinstance(values, list | tuple) or any(
            not isinstance(item, expected_type) for item in values
        ):
            raise ValueError(f"{label} must be a list or tuple of valid rows.")
    if type(min_breakdown_sample) is not int or min_breakdown_sample < 1:
        raise ValueError("Minimum breakdown sample must be a positive integer.")

    instrument_keys = [item.symbol_key for item in instruments]
    if (
        any(not value for value in instrument_keys)
        or len(set(instrument_keys)) != len(instrument_keys)
        or any(not item.symbol for item in instruments)
    ):
        raise ValueError("Instrument keys must be non-empty and unique with labels.")

    concept_ids = [item.id for item in concepts]
    if (
        any(not value for value in concept_ids)
        or len(set(concept_ids)) != len(concept_ids)
        or any(not item.name for item in concepts)
        or any(
            item.role not in {"REQUIRED", "ANY_OF", "TAG", "VETO"}
            for item in concepts
        )
        or any(type(item.is_archived) is not bool for item in concepts)
    ):
        raise ValueError("Concepts require unique IDs, names, and valid roles.")

    session_ids = [item.id for item in sessions]
    session_hours = [item.start_hour for item in sessions]
    if (
        len(sessions) != 4
        or any(not value for value in session_ids)
        or len(set(session_ids)) != len(session_ids)
        or any(not item.name for item in sessions)
        or session_hours[0] != 0
        or any(
            type(hour) is not int or hour < 0 or hour > 23
            for hour in session_hours
        )
        or any(left >= right for left, right in zip(session_hours, session_hours[1:]))
    ):
        raise ValueError(
            "Sessions require four unique IDs and ascending hours from 0."
        )

    known_concepts = set(concept_ids)
    for item in trades:
        if not item.symbol_key:
            raise ValueError("Breakdown Trades require a non-empty instrument key.")
        if item.direction not in {"LONG", "SHORT"}:
            raise ValueError("Breakdown Trade direction must be LONG or SHORT.")
        if not isinstance(item.trade_date, str):
            raise ValueError("Breakdown Trades require an ISO trade date.")
        try:
            parsed_date = date.fromisoformat(item.trade_date)
        except ValueError:
            raise ValueError("Breakdown Trade dates must use YYYY-MM-DD.") from None
        if parsed_date.isoformat() != item.trade_date:
            raise ValueError("Breakdown Trade dates must be date-only ISO values.")
        if type(item.time_of_day_eligible) is not bool:
            raise ValueError("Time-of-day eligibility must be boolean.")
        if item.entry_time is None:
            if item.time_of_day_eligible:
                raise ValueError("A time-eligible Trade must have an entry time.")
        else:
            if (
                not isinstance(item.entry_time, str)
                or len(item.entry_time) != 5
                or item.entry_time[2] != ":"
                or not item.entry_time[:2].isdigit()
                or not item.entry_time[3:].isdigit()
            ):
                raise ValueError("Entry time must use HH:MM.")
            hour, minute = int(item.entry_time[:2]), int(item.entry_time[3:])
            if hour > 23 or minute > 59:
                raise ValueError("Entry time must be a valid local HH:MM value.")
        if type(item.net_pl) is not Decimal or not item.net_pl.is_finite():
            raise ValueError("Breakdown net P/L must be a finite Decimal.")
        if type(item.r_multiple) is not Decimal or not item.r_multiple.is_finite():
            raise ValueError("Breakdown R multiple must be a finite Decimal.")
        if item.adherence is not None and (
            type(item.adherence) is not Decimal
            or not item.adherence.is_finite()
            or item.adherence < 0
            or item.adherence > 1
        ):
            raise ValueError(
                "Breakdown adherence must be a Decimal from 0 to 1 or None."
            )
        if (
            not isinstance(item.concept_ids, tuple)
            or any(
                not isinstance(value, str) or not value
                for value in item.concept_ids
            )
            or len(set(item.concept_ids)) != len(item.concept_ids)
            or not set(item.concept_ids).issubset(known_concepts)
        ):
            raise ValueError("Trade Concept IDs must be unique configured Concept IDs.")

    def performance(rows: list[DashboardBreakdownTrade]) -> dict[str, object]:
        count = len(rows)
        if count == 0:
            return {
                "trades": 0,
                "win_rate": None,
                "net_pl": None,
                "average_pl": None,
                "average_r": None,
                "profit_factor": None,
                "average_adherence": None,
            }
        wins = sum(item.net_pl > 0 for item in rows)
        net_pl = sum((item.net_pl for item in rows), Decimal("0"))
        gross_profit = sum(
            (item.net_pl for item in rows if item.net_pl > 0), Decimal("0")
        )
        gross_loss = -sum(
            (item.net_pl for item in rows if item.net_pl < 0), Decimal("0")
        )
        if gross_loss > 0:
            profit_factor: Decimal | str = gross_profit / gross_loss
        elif gross_profit > 0:
            profit_factor = "no losses"
        else:
            profit_factor = "–"
        adherence_values = [
            item.adherence for item in rows if item.adherence is not None
        ]
        return {
            "trades": count,
            "win_rate": Decimal(wins) / Decimal(count),
            "net_pl": net_pl,
            "average_pl": net_pl / Decimal(count),
            "average_r": sum(
                (item.r_multiple for item in rows), Decimal("0")
            ) / Decimal(count),
            "profit_factor": profit_factor,
            "average_adherence": (
                None if not adherence_values else sum(
                    adherence_values, Decimal("0")
                ) / Decimal(len(adherence_values))
            ),
        }

    def categorical_row(
        key: str,
        value: object,
        rows: list[DashboardBreakdownTrade],
        **identity: object,
    ) -> dict[str, object]:
        count = len(rows)
        return {
            key: value,
            **identity,
            **performance(rows),
            "flag": (
                "low sample"
                if 0 < count < min_breakdown_sample else None
            ),
        }

    instrument_groups = {key: [] for key in instrument_keys}
    direction_groups = {"LONG": [], "SHORT": []}
    session_groups = {item.id: [] for item in sessions}
    weekday_groups = {index: [] for index in range(7)}
    hour_groups = {index: [] for index in range(24)}
    concept_present = {concept_id: [] for concept_id in concept_ids}

    for item in trades:
        if item.symbol_key in instrument_groups:
            instrument_groups[item.symbol_key].append(item)
        direction_groups[item.direction].append(item)
        for concept_id in item.concept_ids:
            concept_present[concept_id].append(item)
        weekday_groups[date.fromisoformat(item.trade_date).weekday()].append(item)
        if item.time_of_day_eligible:
            hour = int(item.entry_time[:2])
            session = sessions[0]
            for candidate in sessions:
                if candidate.start_hour > hour:
                    break
                session = candidate
            session_groups[session.id].append(item)
            hour_groups[hour].append(item)

    total_trade_count = len(trades)
    total_wins = sum(item.net_pl > 0 for item in trades)
    total_r = sum((item.r_multiple for item in trades), Decimal("0"))

    def concept_population(
        rows: list[DashboardBreakdownTrade],
    ) -> dict[str, object]:
        count = len(rows)
        if count == 0:
            return {"trades": 0, "win_rate": None, "average_r": None}
        return {
            "trades": count,
            "win_rate": Decimal(sum(item.net_pl > 0 for item in rows)) / Decimal(count),
            "average_r": sum(
                (item.r_multiple for item in rows), Decimal("0")
            ) / Decimal(count),
        }

    concept_rows = []
    for concept in concepts:
        present = concept_population(concept_present[concept.id])
        present_count = present["trades"]
        absent_count = total_trade_count - present_count
        absent_wins = total_wins - sum(
            item.net_pl > 0 for item in concept_present[concept.id]
        )
        present_r_total = sum(
            (item.r_multiple for item in concept_present[concept.id]),
            Decimal("0"),
        )
        absent_average = (
            None
            if absent_count == 0
            else (total_r - present_r_total) / Decimal(absent_count)
        )
        absent = {
            "trades": absent_count,
            "win_rate": (
                None
                if absent_count == 0
                else Decimal(absent_wins) / Decimal(absent_count)
            ),
            "average_r": absent_average,
        }
        present_average = present["average_r"]
        concept_rows.append({
            "concept_id": concept.id,
            "name": concept.name,
            "role": concept.role,
            "is_archived": concept.is_archived,
            "label": f"{concept.name} ({concept.role})",
            "present": present,
            "not_present": absent,
            "average_r_difference": (
                None
                if present_average is None or absent_average is None
                else present_average - absent_average
            ),
            "flag": (
                "low sample"
                if (
                    present_count < min_breakdown_sample
                    or absent_count < min_breakdown_sample
                )
                else None
            ),
        })

    weekday_names = (
        "Monday", "Tuesday", "Wednesday", "Thursday",
        "Friday", "Saturday", "Sunday",
    )
    return {
        "instruments": [
            categorical_row(
                "symbol", item.symbol, instrument_groups[item.symbol_key],
                symbol_key=item.symbol_key,
            )
            for item in instruments
        ],
        "directions": [
            categorical_row("direction", direction, direction_groups[direction])
            for direction in ("LONG", "SHORT")
        ],
        "concepts": concept_rows,
        "sessions": [
            categorical_row(
                "session", item.name, session_groups[item.id], session_id=item.id,
                start_hour=item.start_hour,
            )
            for item in sessions
        ],
        "weekdays": [
            categorical_row(
                "weekday", weekday_names[index], weekday_groups[index],
                weekday_number=index + 1,
            )
            for index in range(7)
        ],
        "entry_hours": [
            categorical_row("hour", hour, hour_groups[hour])
            for hour in range(24)
        ],
    }
