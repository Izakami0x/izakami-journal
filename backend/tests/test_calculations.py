from decimal import Decimal

import pytest

from backend.app.calculations import TradeCalculationInput, calculate_trade


def _calculate(**overrides):
    values = {
        "direction": "LONG",
        "entry_price": "100",
        "initial_stop": "95",
        "exit_price": "110",
        "pnl_mode": "R_ONLY",
        "assumed_risk": "200",
    }
    values.update(overrides)
    return calculate_trade(TradeCalculationInput(**values))


@pytest.mark.parametrize(
    ("overrides", "expected"),
    [
        (
            {
                "direction": "LONG",
                "entry_price": "100",
                "initial_stop": "95",
                "exit_price": "110",
                "pnl_mode": "R_ONLY",
                "assumed_risk": "200",
                "size": "2",
                "fees": "999",
                "value_per_point": "10",
            },
            ("5", "200", "400", "400", "2", "WIN"),
        ),
        (
            {
                "direction": "SHORT",
                "entry_price": "100",
                "initial_stop": "105",
                "exit_price": "90",
                "pnl_mode": "R_ONLY",
                "assumed_risk": "200",
            },
            ("5", "200", "400", "400", "2", "WIN"),
        ),
        (
            {
                "entry_price": "100",
                "initial_stop": "95",
                "exit_price": "95",
                "pnl_mode": "R_ONLY",
                "assumed_risk": "200",
            },
            ("5", "200", "-200", "-200", "-1", "LOSS"),
        ),
        (
            {
                "entry_price": "100",
                "initial_stop": "95",
                "exit_price": "100",
                "pnl_mode": "R_ONLY",
                "assumed_risk": "200",
            },
            ("5", "200", "0", "0", "0", "BE"),
        ),
        (
            {
                "entry_price": "100",
                "initial_stop": "95",
                "exit_price": "110",
                "pnl_mode": "CURRENCY",
                "assumed_risk": "200",
                "size": "2",
                "fees": "3",
                "value_per_point": "10",
            },
            ("5", "100", "200", "197", "1.97", "WIN"),
        ),
        (
            {
                "direction": "SHORT",
                "entry_price": "100",
                "initial_stop": "105",
                "exit_price": "90",
                "pnl_mode": "CURRENCY",
                "assumed_risk": "200",
                "size": "2",
                "fees": "3",
                "value_per_point": "10",
            },
            ("5", "100", "200", "197", "1.97", "WIN"),
        ),
        (
            {
                "entry_price": "100",
                "initial_stop": "95",
                "exit_price": "100.1",
                "pnl_mode": "CURRENCY",
                "assumed_risk": "200",
                "size": "2",
                "fees": "3",
                "value_per_point": "10",
            },
            ("5", "100", "2", "-1", "-0.01", "LOSS"),
        ),
        (
            {
                "entry_price": "100",
                "initial_stop": "95",
                "exit_price": "110",
                "pnl_mode": "CURRENCY",
                "assumed_risk": "200",
                "size": "2",
                "fees": "0",
            },
            ("5", "10", "20", "20", "2", "WIN"),
        ),
        (
            {
                "entry_price": "100",
                "initial_stop": "95",
                "exit_price": "110",
                "pnl_mode": "R_ONLY",
                "assumed_risk": "500",
            },
            ("5", "500", "1000", "1000", "2", "WIN"),
        ),
    ],
)
def test_single_trade_calculations_match_literal_reference_vectors(overrides, expected):
    result = _calculate(**overrides)

    actual = (
        result.risk_per_unit,
        result.risk_amount,
        result.gross_pl,
        result.net_pl,
        result.r_multiple,
        result.outcome,
    )
    assert actual == tuple(
        Decimal(value) if index < 5 else value
        for index, value in enumerate(expected)
    )


def test_r_only_ignores_size_fees_and_multiplier_entirely():
    result = _calculate(
        size="not-a-number",
        fees="-999",
        value_per_point="0",
    )

    assert result.gross_pl == Decimal("400")
    assert result.net_pl == Decimal("400")
    assert result.value_per_point is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"direction": "SIDEWAYS"},
        {"initial_stop": "100"},
        {"initial_stop": "101"},
        {"direction": "SHORT", "initial_stop": "99"},
        {"pnl_mode": "CURRENCY"},
        {"pnl_mode": "CURRENCY", "size": "0"},
        {"pnl_mode": "CURRENCY", "size": "-1"},
        {"pnl_mode": "CURRENCY", "size": "2", "fees": "-1"},
        {"pnl_mode": "R_ONLY", "assumed_risk": "0"},
        {"entry_price": "NaN"},
    ],
)
def test_invalid_calculation_inputs_are_rejected(overrides):
    with pytest.raises(ValueError):
        _calculate(**overrides)


def test_binary_float_inputs_are_rejected():
    with pytest.raises(ValueError, match="decimal string"):
        calculate_trade(
            TradeCalculationInput(
                direction="LONG",
                entry_price=100.0,
                initial_stop="95",
                exit_price="110",
                pnl_mode="R_ONLY",
                assumed_risk="200",
            )
        )


@pytest.mark.parametrize(
    ("diagnostics", "expected"),
    [
        ({"exclusions": [], "warnings": [], "analysis_omissions": []}, True),
        (
            {
                "exclusions": [],
                "warnings": [{"code": "missing_phase"}],
                "analysis_omissions": [{"code": "missing_entry_time"}],
                "has_exclusions": False,
            },
            True,
        ),
        (
            {
                "exclusions": [{"code": "missing_required_trade_date"}],
                "warnings": [],
                "analysis_omissions": [],
                "has_exclusions": True,
            },
            False,
        ),
    ],
)
def test_statistical_eligibility_uses_only_phase_06_exclusions(
    diagnostics, expected
):
    from backend.app.calculations import is_statistically_eligible

    assert is_statistically_eligible(diagnostics) is expected


def test_calculate_trade_if_eligible_skips_excluded_trade():
    from backend.app.calculations import calculate_trade_if_eligible

    result = calculate_trade_if_eligible(
        TradeCalculationInput(
            direction="LONG",
            entry_price="100",
            initial_stop="95",
            exit_price="110",
            pnl_mode="R_ONLY",
            assumed_risk="200",
        ),
        {
            "exclusions": [{"code": "missing_required_trade_date"}],
            "warnings": [],
            "analysis_omissions": [],
            "has_exclusions": True,
        },
    )

    assert result is None


def test_calculate_trade_if_eligible_calculates_warning_only_trade():
    from backend.app.calculations import calculate_trade_if_eligible

    result = calculate_trade_if_eligible(
        TradeCalculationInput(
            direction="LONG",
            entry_price="100",
            initial_stop="95",
            exit_price="110",
            pnl_mode="R_ONLY",
            assumed_risk="200",
        ),
        {
            "exclusions": [],
            "warnings": [{"code": "missing_phase"}],
            "analysis_omissions": [{"code": "missing_entry_time"}],
            "has_exclusions": False,
        },
    )

    assert result is not None
    assert result.net_pl == Decimal("400")


def test_currency_gross_pl_avoids_intermediate_repeating_division():
    result = _calculate(
        entry_price="100",
        initial_stop="97",
        exit_price="101",
        pnl_mode="CURRENCY",
        size="3",
        fees="0",
        value_per_point="7",
    )

    assert result.risk_amount == Decimal("63")
    assert result.gross_pl == Decimal("21")
    assert result.net_pl == Decimal("21")


@pytest.mark.parametrize(
    "diagnostics",
    [
        None,
        {},
        {"exclusions": None},
        {"exclusions": "none"},
    ],
)
def test_statistical_eligibility_rejects_malformed_diagnostics(diagnostics):
    from backend.app.calculations import is_statistically_eligible

    with pytest.raises(ValueError):
        is_statistically_eligible(diagnostics)



def test_excursion_metrics_match_literal_long_reference_vector():
    from backend.app.calculations import calculate_excursions

    result = calculate_excursions(
        direction="LONG",
        entry_price="100",
        initial_stop="95",
        mae_price="97",
        mfe_price="112",
        realized_r="1.97",
    )

    assert result.mae_r == Decimal("0.6")
    assert result.mfe_r == Decimal("2.4")
    assert result.capture_pct == Decimal("1.97") / Decimal("2.4")


def test_excursion_metrics_match_literal_short_reference_vector():
    from backend.app.calculations import calculate_excursions

    result = calculate_excursions(
        direction="SHORT",
        entry_price="100",
        initial_stop="105",
        mae_price="103",
        mfe_price="88",
    )

    assert result.mae_r == Decimal("0.6")
    assert result.mfe_r == Decimal("2.4")
    assert result.capture_pct is None


def test_excursions_floor_at_zero_and_preserve_missing_values():
    from backend.app.calculations import calculate_excursions

    result = calculate_excursions(
        direction="LONG",
        entry_price="100",
        initial_stop="95",
        mae_price="101",
        mfe_price="99",
        realized_r="2",
    )

    assert result.mae_r == Decimal("0")
    assert result.mfe_r == Decimal("0")
    assert result.capture_pct is None

    missing = calculate_excursions(
        direction="LONG",
        entry_price="100",
        initial_stop="95",
        mae_price=None,
        mfe_price=None,
    )
    assert missing.mae_r is None
    assert missing.mfe_r is None
    assert missing.capture_pct is None


def test_target_test_matches_literal_reference_vector():
    from backend.app.calculations import calculate_target_test

    result = calculate_target_test(["2.4", "1.2", "2.1", "0.5"], "2")

    assert result is not None
    assert result.eligible_count == 4
    assert result.reached_count == 2
    assert result.reach_probability == Decimal("0.5")
    assert result.estimated_expectancy_r == Decimal("0.5")


def test_target_test_uses_only_recorded_nonnegative_mfe_values():
    from backend.app.calculations import calculate_target_test

    result = calculate_target_test(
        ["2", None, "0", "-0.1", "1.5"],
        "1.5",
    )

    assert result is not None
    assert result.eligible_count == 3
    assert result.reached_count == 2
    assert result.reach_probability == Decimal("2") / Decimal("3")
    assert result.estimated_expectancy_r == Decimal("2") / Decimal("3")


def test_target_test_returns_none_without_eligible_mfe_and_rejects_invalid_target():
    from backend.app.calculations import calculate_target_test

    assert calculate_target_test([None, "-1"], "2") is None
    with pytest.raises(ValueError, match="greater than zero"):
        calculate_target_test(["1"], "0")
    with pytest.raises(ValueError, match="decimal string"):
        calculate_target_test([1.0], "1")



@pytest.mark.parametrize(
    ("field", "message"),
    [
        ("mae_price", "MAE price must be greater than zero"),
        ("mfe_price", "MFE price must be greater than zero"),
    ],
)
def test_excursion_prices_must_be_positive(field, message):
    from backend.app.calculations import calculate_excursions

    values = {
        "direction": "LONG",
        "entry_price": "100",
        "initial_stop": "95",
        "mae_price": "97",
        "mfe_price": "112",
    }
    values[field] = "0"
    with pytest.raises(ValueError, match=message):
        calculate_excursions(**values)
