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
