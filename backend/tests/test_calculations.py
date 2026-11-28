from decimal import Decimal

import pytest

from backend.app.calculations import (
    DashboardBreakdownConcept,
    DashboardBreakdownInstrument,
    DashboardBreakdownSession,
    DashboardBreakdownTrade,
    DashboardComparisonPlaybook,
    DashboardComparisonTrade,
    PlaybookConceptRule,
    TradeAggregateInput,
    TradeCalculationInput,
    TradeRiskRewardInput,
    calculate_cumulative_r_curve,
    calculate_daily_r_series,
    calculate_dashboard_date_comparisons,
    calculate_dashboard_entity_breakdowns,
    calculate_dashboard_expectancy,
    calculate_dashboard_verdict,
    calculate_execution_behavior,
    calculate_trade,
    calculate_trade_aggregates,
    calculate_trade_risk_reward,
    generate_target_ladder,
)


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


def test_playbook_adherence_matches_required_any_of_tag_and_veto_vector():
    from backend.app.calculations import (
        PlaybookConceptRule,
        calculate_playbook_adherence,
    )

    result = calculate_playbook_adherence(
        selected_concepts=[
            PlaybookConceptRule("C01", "REQUIRED"),
            PlaybookConceptRule("C02", "ANY_OF"),
            PlaybookConceptRule("C03", "ANY_OF"),
            PlaybookConceptRule("C15", "TAG"),
            PlaybookConceptRule("C13", "VETO"),
        ],
        present_concept_ids={"C01", "C03", "C13", "C15"},
        mistake_tag=None,
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.rules_required == 2
    assert result.rules_met == 2
    assert result.rule_adherence == Decimal("1")
    assert result.veto_count == 1
    assert result.extra_concept_count == 0
    assert result.plan_followed is False


def test_playbook_adherence_any_of_group_counts_once_when_none_present():
    from backend.app.calculations import (
        PlaybookConceptRule,
        calculate_playbook_adherence,
    )

    result = calculate_playbook_adherence(
        selected_concepts=[
            PlaybookConceptRule("C01", "REQUIRED"),
            PlaybookConceptRule("C02", "ANY_OF"),
            PlaybookConceptRule("C03", "ANY_OF"),
        ],
        present_concept_ids={"C01"},
        mistake_tag=None,
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.rules_required == 2
    assert result.rules_met == 1
    assert result.rule_adherence == Decimal("0.5")
    assert result.plan_followed is False


def test_playbook_adherence_ignores_tag_and_counts_extra_concepts_separately():
    from backend.app.calculations import (
        PlaybookConceptRule,
        calculate_playbook_adherence,
    )

    result = calculate_playbook_adherence(
        selected_concepts=[
            PlaybookConceptRule("C01", "REQUIRED"),
            PlaybookConceptRule("C15", "TAG"),
        ],
        present_concept_ids={"C01", "C15", "C16"},
        mistake_tag=None,
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.rules_required == 1
    assert result.rules_met == 1
    assert result.rule_adherence == Decimal("1")
    assert result.extra_concept_count == 1
    assert result.plan_followed is True


def test_playbook_with_no_required_rules_has_blank_adherence_and_is_not_followed():
    from backend.app.calculations import (
        PlaybookConceptRule,
        calculate_playbook_adherence,
    )

    result = calculate_playbook_adherence(
        selected_concepts=[
            PlaybookConceptRule("C15", "TAG"),
            PlaybookConceptRule("C13", "VETO"),
        ],
        present_concept_ids=set(),
        mistake_tag=None,
        follow_threshold="0",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.rules_required == 0
    assert result.rules_met == 0
    assert result.rule_adherence is None
    assert result.plan_followed is False


@pytest.mark.parametrize("mistake_tag", ["FOMO/chased", "Revenge trade", "Moved stop"])
def test_mistake_tag_blocks_plan_followed(mistake_tag):
    from backend.app.calculations import (
        PlaybookConceptRule,
        calculate_playbook_adherence,
    )

    result = calculate_playbook_adherence(
        selected_concepts=[PlaybookConceptRule("C01", "REQUIRED")],
        present_concept_ids={"C01"},
        mistake_tag=mistake_tag,
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.rule_adherence == Decimal("1")
    assert result.plan_followed is False


def test_archived_required_concept_is_excluded_only_for_trades_in_archive_interval():
    from backend.app.calculations import (
        PlaybookConceptRule,
        calculate_playbook_adherence,
    )

    selected = [
        PlaybookConceptRule("C01", "REQUIRED", "2026-11-27T10:00:00+00:00"),
        PlaybookConceptRule("C02", "REQUIRED"),
    ]
    historical = calculate_playbook_adherence(
        selected_concepts=selected,
        present_concept_ids={"C02"},
        mistake_tag=None,
        follow_threshold="1",
        trade_created_at="2026-11-27T09:59:59+00:00",
    )
    during_archive = calculate_playbook_adherence(
        selected_concepts=selected,
        present_concept_ids={"C02"},
        mistake_tag=None,
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:01+00:00",
    )

    assert historical.rules_required == 2
    assert historical.rules_met == 1
    assert historical.rule_adherence == Decimal("0.5")
    assert historical.plan_followed is False
    assert during_archive.rules_required == 1
    assert during_archive.rules_met == 1
    assert during_archive.rule_adherence == Decimal("1")
    assert during_archive.plan_followed is True


def test_restored_concept_relationship_participates_again_in_current_configuration():
    from backend.app.calculations import (
        PlaybookConceptRule,
        calculate_playbook_adherence,
    )

    restored = calculate_playbook_adherence(
        selected_concepts=[PlaybookConceptRule("C01", "REQUIRED", None)],
        present_concept_ids=set(),
        mistake_tag=None,
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:01+00:00",
    )

    assert restored.rules_required == 1
    assert restored.rules_met == 0
    assert restored.rule_adherence == Decimal("0")
    assert restored.plan_followed is False


@pytest.mark.parametrize(
    ("selected_concepts", "present_concept_ids", "threshold", "created_at"),
    [
        ([PlaybookConceptRule("C01", "UNKNOWN")], set(), "1",
         "2026-11-27T10:00:00+00:00"),
        ([PlaybookConceptRule("C01", "REQUIRED")], set(), "1.1",
         "2026-11-27T10:00:00+00:00"),
        ([PlaybookConceptRule("C01", "REQUIRED")], set(), "1",
         "2026-11-27T10:00:00"),
    ],
)
def test_playbook_adherence_rejects_invalid_rule_configuration(
    selected_concepts, present_concept_ids, threshold, created_at
):
    from backend.app.calculations import calculate_playbook_adherence

    with pytest.raises(ValueError):
        calculate_playbook_adherence(
            selected_concepts=selected_concepts,
            present_concept_ids=present_concept_ids,
            mistake_tag=None,
            follow_threshold=threshold,
            trade_created_at=created_at,
        )


def test_reserved_none_mistake_tag_does_not_block_plan_followed():
    from backend.app.calculations import calculate_playbook_adherence

    result = calculate_playbook_adherence(
        selected_concepts=[PlaybookConceptRule("C01", "REQUIRED")],
        present_concept_ids={"C01"},
        mistake_tag="None",
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.plan_followed is True


def test_trade_created_at_equal_to_archive_timestamp_is_within_archive_interval():
    from backend.app.calculations import calculate_playbook_adherence

    result = calculate_playbook_adherence(
        selected_concepts=[
            PlaybookConceptRule("C01", "REQUIRED", "2026-11-27T10:00:00+00:00"),
            PlaybookConceptRule("C02", "REQUIRED"),
        ],
        present_concept_ids={"C02"},
        mistake_tag=None,
        follow_threshold="1",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.rules_required == 1
    assert result.rules_met == 1
    assert result.rule_adherence == Decimal("1")


def test_plan_followed_threshold_is_inclusive():
    from backend.app.calculations import calculate_playbook_adherence

    result = calculate_playbook_adherence(
        selected_concepts=[
            PlaybookConceptRule("C01", "REQUIRED"),
            PlaybookConceptRule("C02", "REQUIRED"),
        ],
        present_concept_ids={"C01"},
        mistake_tag=None,
        follow_threshold="0.5",
        trade_created_at="2026-11-27T10:00:00+00:00",
    )

    assert result.rule_adherence == Decimal("0.5")
    assert result.plan_followed is True



def test_equity_curve_matches_filtered_ordered_reference_vector():
    from backend.app.calculations import calculate_equity_curve

    points = calculate_equity_curve(
        starting_balance="1000",
        net_pl_values=["100", "-40", "999", "-80", "0", "50", "-20"],
        included=[True, True, False, True, True, True, True],
    )

    assert [point.equity for point in points] == [
        Decimal("1100"), Decimal("1060"), Decimal("1060"),
        Decimal("980"), Decimal("980"), Decimal("1030"), Decimal("1010"),
    ]
    assert [point.peak_equity for point in points] == [
        Decimal("1100"), Decimal("1100"), Decimal("1100"),
        Decimal("1100"), Decimal("1100"), Decimal("1100"), Decimal("1100"),
    ]
    assert [point.drawdown for point in points] == [
        Decimal("0"), Decimal("-40"), Decimal("-40"),
        Decimal("-120"), Decimal("-120"), Decimal("-70"), Decimal("-90"),
    ]
    assert [point.streak for point in points] == [1, -1, -1, -2, 0, 1, -1]
    assert points[2].drawdown_pct == Decimal("-40") / Decimal("1100")


def test_equity_curve_updates_peak_and_recovers_from_drawdown():
    from backend.app.calculations import calculate_equity_curve

    points = calculate_equity_curve(
        starting_balance="1000",
        net_pl_values=["100", "-50", "100"],
        included=[True, True, True],
    )

    assert [point.equity for point in points] == [
        Decimal("1100"), Decimal("1050"), Decimal("1150"),
    ]
    assert [point.peak_equity for point in points] == [
        Decimal("1100"), Decimal("1100"), Decimal("1150"),
    ]
    assert [point.drawdown for point in points] == [
        Decimal("0"), Decimal("-50"), Decimal("0"),
    ]
    assert [point.streak for point in points] == [1, -1, 1]


@pytest.mark.parametrize(
    ("net_pl_values", "included", "starting_balance"),
    [
        (["1"], [], "100"),
        (["1"], [1], "100"),
        ([None], [True], "100"),
        (["1"], [False], "0"),
        (["NaN"], [True], "100"),
    ],
)
def test_equity_curve_rejects_invalid_inputs(net_pl_values, included, starting_balance):
    from backend.app.calculations import calculate_equity_curve

    with pytest.raises(ValueError):
        calculate_equity_curve(
            net_pl_values=net_pl_values,
            included=included,
            starting_balance=starting_balance,
        )



def _aggregate_trade(net_pl, r_multiple, trade_date="2026-01-01"):
    return TradeAggregateInput(
        trade_date=trade_date,
        net_pl=Decimal(net_pl),
        r_multiple=Decimal(r_multiple),
    )


def test_trade_aggregates_match_mixed_outcome_reference_vector():
    trades = [
        _aggregate_trade("400", "2"),
        _aggregate_trade("-200", "-1"),
        _aggregate_trade("0", "0"),
        _aggregate_trade("200", "1"),
        _aggregate_trade("-200", "-1"),
    ]

    result = calculate_trade_aggregates(trades, starting_balance="10000")

    assert result.trade_count == 5
    assert (result.wins, result.losses, result.breakeven) == (2, 2, 1)
    assert result.win_rate == Decimal("0.4")
    assert result.gross_profit == Decimal("600")
    assert result.gross_loss == Decimal("400")
    assert result.profit_factor == Decimal("1.5")
    assert result.net_pl == Decimal("200")
    assert result.net_r == Decimal("1")
    assert result.average_r == Decimal("0.2")
    assert result.average_net_pl == Decimal("40")
    assert result.return_on_starting_balance == Decimal("0.02")

    assert result.average_win_pl == Decimal("300")
    assert result.average_loss_pl == Decimal("200")
    assert result.payoff_ratio == Decimal("1.5")
    assert result.expectancy_pl == Decimal("40")
    assert result.expectancy_pl == result.average_net_pl
    assert result.largest_win == Decimal("400")
    assert result.largest_loss == Decimal("-200")
    assert result.loss_rate == Decimal("0.4")
    assert result.standard_deviation_r == (Decimal("1.7")).sqrt()
    assert result.t_stat == Decimal("0.2") / (
        result.standard_deviation_r / Decimal("5").sqrt()
    )
    assert result.sample_vs_minimum == "5 / 30"
    assert result.sample_size_ok is False



def test_dashboard_statistics_match_exact_and_below_threshold_vectors():
    exact = calculate_trade_aggregates(
        [
            _aggregate_trade("100", "1"),
            _aggregate_trade("100", "1"),
            _aggregate_trade("400", "4"),
        ],
        starting_balance="1000",
        min_sample=3,
    )
    assert exact.standard_deviation_r == Decimal("3").sqrt()
    assert exact.t_stat == Decimal("2")
    assert exact.sample_vs_minimum == "3 / 3"
    assert exact.sample_size_ok is True

    below = calculate_trade_aggregates(
        [
            _aggregate_trade("100", "0"),
            _aggregate_trade("100", "1"),
            _aggregate_trade("100", "2"),
        ],
        starting_balance="1000",
        min_sample=4,
    )
    assert below.standard_deviation_r == Decimal("1")
    assert below.t_stat == Decimal("3").sqrt()
    assert below.sample_vs_minimum == "3 / 4"
    assert below.sample_size_ok is False


@pytest.mark.parametrize(
    ("r_values", "expected_count"),
    [
        (["2"], 1),
        (["2", "2", "2"], 3),
    ],
)
def test_dashboard_t_stat_returns_zero_for_small_sample_or_zero_variance(
    r_values, expected_count
):
    result = calculate_trade_aggregates(
        [_aggregate_trade("100", value) for value in r_values],
        starting_balance="1000",
    )
    assert result.trade_count == expected_count
    assert result.standard_deviation_r == Decimal("0")
    assert result.t_stat == Decimal("0")


def test_dashboard_largest_win_and_loss_use_entire_supplied_population():
    result = calculate_trade_aggregates(
        [
            _aggregate_trade("120", "1.2"),
            _aggregate_trade("-45", "-0.45"),
            _aggregate_trade("30", "0.3"),
            _aggregate_trade("-80", "-0.8"),
        ],
        starting_balance="1000",
    )
    assert result.largest_win == Decimal("120")
    assert result.largest_loss == Decimal("-80")


def test_trade_aggregates_preserve_one_sided_payoff_and_expectancy_states():
    winners_only = calculate_trade_aggregates(
        [
            _aggregate_trade("100", "1"),
            _aggregate_trade("50", "0.5"),
        ],
        starting_balance="1000",
    )
    assert winners_only.average_win_pl == Decimal("75")
    assert winners_only.average_loss_pl == Decimal("0")
    assert winners_only.payoff_ratio == "–"
    assert winners_only.expectancy_pl == Decimal("75")

    losers_only = calculate_trade_aggregates(
        [
            _aggregate_trade("-100", "-1"),
            _aggregate_trade("-50", "-0.5"),
        ],
        starting_balance="1000",
    )
    assert losers_only.average_win_pl == Decimal("0")
    assert losers_only.average_loss_pl == Decimal("75")
    assert losers_only.payoff_ratio == Decimal("0")
    assert losers_only.expectancy_pl == Decimal("-75")


def test_trade_aggregates_preserve_workbook_profitability_empty_states():
    result = calculate_trade_aggregates([], starting_balance="1000")
    assert result.average_win_pl == Decimal("0")
    assert result.average_loss_pl == Decimal("0")
    assert result.payoff_ratio == "–"
    assert result.expectancy_pl is None
    assert result.largest_win == Decimal("0")
    assert result.largest_loss == Decimal("0")
    assert result.loss_rate == Decimal("0")
    assert result.standard_deviation_r == Decimal("0")
    assert result.t_stat == Decimal("0")
    assert result.sample_vs_minimum == "0 / 30"
    assert result.sample_size_ok is False


@pytest.mark.parametrize("min_sample", [0, -1, True, 1.5])
def test_trade_aggregates_reject_invalid_minimum_sample(min_sample):
    with pytest.raises(ValueError):
        calculate_trade_aggregates(
            [], starting_balance="1000", min_sample=min_sample
        )


def test_trade_aggregates_calculate_recovery_factor_from_filtered_equity():
    trades = [
        _aggregate_trade("400", "2"),
        _aggregate_trade("-200", "-1"),
        _aggregate_trade("0", "0"),
        _aggregate_trade("200", "1"),
        _aggregate_trade("-200", "-1"),
    ]

    result = calculate_trade_aggregates(trades, starting_balance="10000")

    assert result.net_pl == Decimal("200")
    assert result.max_drawdown == Decimal("200")
    assert result.max_drawdown_pct == Decimal("200") / Decimal("10400")
    assert result.recovery_factor == Decimal("1")
    assert result.current_equity == Decimal("10200")
    assert result.peak_equity == Decimal("10400")
    assert result.current_drawdown == Decimal("-200")


@pytest.mark.parametrize(
    ("net_values", "expected_profit_factor"),
    [
        (["100", "50"], "no losses"),
        (["0", "0"], "–"),
        (["-100", "-50"], Decimal("0")),
        (["100", "-50"], Decimal("2")),
    ],
)
def test_trade_aggregates_preserve_profit_factor_special_states(
    net_values, expected_profit_factor
):
    trades = [_aggregate_trade(value, "0") for value in net_values]

    result = calculate_trade_aggregates(trades, starting_balance="1000")

    assert result.profit_factor == expected_profit_factor


def test_trade_aggregates_calculate_daily_win_rate_from_daily_net_pl():
    trades = [
        _aggregate_trade("100", "1", "2026-01-05"),
        _aggregate_trade("-20", "-0.2", "2026-01-05"),
        _aggregate_trade("50", "0.5", "2026-01-06"),
        _aggregate_trade("-50", "-0.5", "2026-01-06"),
        _aggregate_trade("-10", "-0.1", "2026-01-07"),
    ]

    result = calculate_trade_aggregates(trades, starting_balance="1000")

    assert result.days_traded == 3
    assert result.winning_days == 1
    assert result.daily_win_rate == Decimal("1") / Decimal("3")


def test_trade_aggregates_empty_population_has_undefined_rates_and_averages():
    result = calculate_trade_aggregates([], starting_balance="1000")

    assert result.trade_count == 0
    assert result.wins == result.losses == result.breakeven == 0
    assert result.win_rate is None
    assert result.average_r is None
    assert result.average_net_pl is None
    assert result.daily_win_rate is None
    assert result.profit_factor == "–"
    assert result.net_pl == Decimal("0")
    assert result.current_equity == Decimal("1000")
    assert result.max_drawdown == Decimal("0")
    assert result.recovery_factor is None


@pytest.mark.parametrize(
    ("trades", "starting_balance"),
    [
        ([_aggregate_trade("1", "1", "2026-1-1")], "1000"),
        ([_aggregate_trade("1", "1", "2026-01-01T10:00:00")], "1000"),
        ([TradeAggregateInput("2026-01-01", 1.0, Decimal("1"))], "1000"),
        ([TradeAggregateInput("2026-01-01", Decimal("1"), Decimal("NaN"))], "1000"),
        ([], "0"),
        ([], "NaN"),
    ],
)
def test_trade_aggregates_reject_invalid_inputs(trades, starting_balance):
    with pytest.raises(ValueError):
        calculate_trade_aggregates(trades, starting_balance=starting_balance)


def test_dashboard_risk_reward_metrics_use_workbook_recorded_excursion_denominators():
    result = calculate_trade_risk_reward([
        TradeRiskRewardInput(
            net_pl=Decimal("400"), r_multiple=Decimal("2"),
            mae_r=Decimal("0.4"), mfe_r=Decimal("2.4"),
            capture_pct=Decimal("0.8333333333333333333333333333"),
        ),
        TradeRiskRewardInput(
            net_pl=Decimal("-200"), r_multiple=Decimal("-1"),
            mae_r=Decimal("1.2"), mfe_r=Decimal("0.8"),
            capture_pct=None,
        ),
        TradeRiskRewardInput(
            net_pl=Decimal("0"), r_multiple=Decimal("0"),
            mae_r=None, mfe_r=None, capture_pct=None,
        ),
    ])

    assert result.average_winner_r == Decimal("2")
    assert result.average_loser_r == Decimal("-1")
    assert result.realized_reward_risk == Decimal("2")
    assert result.average_mae_winners == Decimal("0.4")
    assert result.average_mae_losers == Decimal("1.2")
    assert result.average_mfe_winners == Decimal("2.4")
    assert result.average_mfe_losers == Decimal("0.8")
    assert result.winner_capture_pct == Decimal("0.8333333333333333333333333333")
    assert result.losers_mfe_at_least_1r_pct == Decimal("0")
    assert result.winners_mae_at_least_half_r_pct == Decimal("0")
    assert result.trades_with_both_excursions == 2
    assert result.eligible_trade_count == 3


def test_dashboard_risk_reward_metrics_preserve_empty_denominators():
    result = calculate_trade_risk_reward([
        TradeRiskRewardInput(
            net_pl=Decimal("0"), r_multiple=Decimal("0"),
            mae_r=None, mfe_r=None, capture_pct=None,
        ),
    ])

    assert result.average_winner_r == Decimal("0")
    assert result.average_loser_r == Decimal("0")
    assert result.realized_reward_risk is None
    assert result.average_mae_winners is None
    assert result.average_mfe_losers is None
    assert result.losers_mfe_at_least_1r_pct is None
    assert result.winners_mae_at_least_half_r_pct is None
    assert result.trades_with_both_excursions == 0


def test_dashboard_risk_reward_excursion_thresholds_count_only_recorded_values():
    result = calculate_trade_risk_reward([
        TradeRiskRewardInput(
            net_pl=Decimal("10"), r_multiple=Decimal("1"),
            mae_r=Decimal("0.5"), mfe_r=Decimal("1.2"),
            capture_pct=Decimal("0.8333333333333333333333333333"),
        ),
        TradeRiskRewardInput(
            net_pl=Decimal("-10"), r_multiple=Decimal("-1"),
            mae_r=Decimal("1"), mfe_r=Decimal("1"),
            capture_pct=None,
        ),
        TradeRiskRewardInput(
            net_pl=Decimal("5"), r_multiple=Decimal("0.5"),
            mae_r=None, mfe_r=None, capture_pct=None,
        ),
    ])

    assert result.losers_mfe_at_least_1r_pct == Decimal("1")
    assert result.winners_mae_at_least_half_r_pct == Decimal("1")
    assert result.trades_with_both_excursions == 2
    assert result.eligible_trade_count == 3



def test_execution_behavior_matches_workbook_kpis_and_comparison_populations():
    rows = [
        {
            "trade_date": "2026-11-23", "net_pl": Decimal("20"),
            "r_multiple": Decimal("1"), "adherence": Decimal("1"),
            "plan_followed": True, "veto_count": 0, "evidence_count": 4,
            "phase": "BACKTEST", "mistake_tag": "None",
        },
        {
            "trade_date": "2026-11-23", "net_pl": Decimal("-10"),
            "r_multiple": Decimal("-0.5"), "adherence": Decimal("0.8"),
            "plan_followed": False, "veto_count": 1, "evidence_count": 2,
            "phase": "FORWARD_TEST", "mistake_tag": "FOMO / chased",
        },
        {
            "trade_date": "2026-11-30", "net_pl": Decimal("30"),
            "r_multiple": Decimal("1.5"), "adherence": Decimal("0.4"),
            "plan_followed": False, "veto_count": 0, "evidence_count": 4,
            "phase": "BACKTEST", "mistake_tag": "FOMO / chased",
        },
    ]

    result = calculate_execution_behavior(
        rows,
        mistake_tags=["None", "FOMO / chased", "Revenge trade"],
        max_trades_day=1,
        max_trades_week=1,
    )

    assert result["kpis"] == {
        "adherence_target": "0.7",
        "below_adherence_target": False,
        "average_rule_adherence": "0.7333333333333333333333333333",
        "plan_followed_rate": "0.3333333333333333333333333333",
        "plan_followed_count": 1,
        "day_win_rate": "1",
        "max_win_streak": 1,
        "max_loss_streak": 1,
        "days_traded": 2,
        "weeks_traded": 2,
        "average_trades_per_day": "1.5",
        "most_trades_in_one_day": 2,
        "most_trades_in_one_week": 2,
        "days_over_daily_limit": 1,
        "weeks_over_weekly_limit": 1,
        "best_day_net_pl": "30",
        "worst_day_net_pl": "10",
        "winning_days": 2,
        "losing_days": 0,
        "trades_with_mistake_tag": 2,
        "mistake_tag_share": "0.6666666666666666666666666667",
        "full_screenshot_evidence_trades": 2,
        "full_screenshot_evidence_share": "0.6666666666666666666666666667",
        "trades_with_veto": 1,
        "backtest_trades": 2,
        "forward_test_trades": 1,
        "current_streak": 1,
        "losing_streak_alert": False,
        "losing_streak_alert_threshold": 3,
    }
    assert result["plan_followed_comparison"]["followed"]["trades"] == 1
    assert result["plan_followed_comparison"]["not_followed"]["trades"] == 2
    assert result["adherence_bands"]["100_PERCENT"]["trades"] == 1
    assert result["adherence_bands"]["75_TO_99"]["trades"] == 1
    assert result["adherence_bands"]["BELOW_50"]["trades"] == 1
    assert result["mistake_tag_performance"]["None"]["trades"] == 1
    assert result["mistake_tag_performance"]["FOMO / chased"]["trades"] == 2
    assert result["mistake_tag_performance"]["Revenge trade"]["trades"] == 0
    assert result["plan_followed_comparison"]["followed"]["flag"] == "low sample"
    assert result["plan_followed_comparison"]["not_followed"]["flag"] == "low sample"
    assert result["adherence_bands"]["100_PERCENT"]["flag"] == "low sample"
    assert result["mistake_tag_performance"]["None"]["flag"] == "low sample"
    assert result["mistake_tag_performance"]["Revenge trade"]["flag"] is None


def test_execution_behavior_matches_share_alert_and_low_sample_boundaries():
    rows = [
        {
            "trade_date": "2026-11-23", "net_pl": Decimal("-10"),
            "r_multiple": Decimal("-1"), "adherence": Decimal("1"),
            "plan_followed": True, "veto_count": 0, "evidence_count": 4,
            "phase": "BACKTEST", "mistake_tag": "FOMO / chased",
        },
        {
            "trade_date": "2026-11-24", "net_pl": Decimal("-20"),
            "r_multiple": Decimal("-2"), "adherence": Decimal("0.8"),
            "plan_followed": False, "veto_count": 0, "evidence_count": 3,
            "phase": "BACKTEST", "mistake_tag": "None",
        },
        {
            "trade_date": "2026-11-25", "net_pl": Decimal("-30"),
            "r_multiple": Decimal("-3"), "adherence": Decimal("0.8"),
            "plan_followed": True, "veto_count": 0, "evidence_count": 3,
            "phase": "BACKTEST", "mistake_tag": "None",
        },
    ]
    result = calculate_execution_behavior(
        rows,
        mistake_tags=["None", "FOMO / chased", "Revenge trade"],
        max_trades_day=5,
        max_trades_week=20,
        min_trades_breakdown=2,
        losing_streak_alert=3,
    )
    kpis = result["kpis"]
    assert kpis["mistake_tag_share"] == "0.3333333333333333333333333333"
    assert kpis["full_screenshot_evidence_share"] == "0.3333333333333333333333333333"
    assert kpis["current_streak"] == -3
    assert kpis["losing_streak_alert"] is True
    assert kpis["losing_streak_alert_threshold"] == 3
    assert result["plan_followed_comparison"]["followed"]["flag"] is None
    assert result["plan_followed_comparison"]["not_followed"]["flag"] == "low sample"
    assert result["adherence_bands"]["100_PERCENT"]["flag"] == "low sample"
    assert result["adherence_bands"]["75_TO_99"]["flag"] is None
    assert result["mistake_tag_performance"]["None"]["flag"] is None
    assert result["mistake_tag_performance"]["FOMO / chased"]["flag"] == "low sample"
    assert result["mistake_tag_performance"]["Revenge trade"]["flag"] is None

    after_breakeven = calculate_execution_behavior(
        rows + [{
            "trade_date": "2026-11-26", "net_pl": Decimal("0"),
            "r_multiple": Decimal("0"), "adherence": None,
            "plan_followed": None, "veto_count": 0, "evidence_count": 0,
            "phase": None, "mistake_tag": "None",
        }],
        mistake_tags=["None", "FOMO / chased"],
        max_trades_day=5,
        max_trades_week=20,
        min_trades_breakdown=2,
        losing_streak_alert=3,
    )
    assert after_breakeven["kpis"]["current_streak"] == 0
    assert after_breakeven["kpis"]["losing_streak_alert"] is False


def test_execution_behavior_preserves_empty_populations_and_rejects_invalid_limits():
    result = calculate_execution_behavior(
        [],
        mistake_tags=["None"],
        max_trades_day=5,
        max_trades_week=20,
    )
    assert result["kpis"]["average_rule_adherence"] is None
    assert result["kpis"]["plan_followed_rate"] is None
    assert result["kpis"]["day_win_rate"] is None
    assert result["kpis"]["days_traded"] == 0
    assert result["kpis"]["mistake_tag_share"] == "0"
    assert result["kpis"]["full_screenshot_evidence_share"] is None
    assert result["kpis"]["losing_streak_alert"] is False
    assert result["kpis"]["losing_streak_alert_threshold"] == 3
    assert result["plan_followed_comparison"]["followed"]["trades"] == 0
    assert result["plan_followed_comparison"]["followed"]["flag"] is None

    with pytest.raises(ValueError, match="positive integer"):
        calculate_execution_behavior(
            [], mistake_tags=["None"], max_trades_day=0, max_trades_week=20
        )
    with pytest.raises(ValueError, match="Minimum breakdown"):
        calculate_execution_behavior(
            [], mistake_tags=["None"], max_trades_day=5, max_trades_week=20,
            min_trades_breakdown=0,
        )
    with pytest.raises(ValueError, match="Losing-streak alert"):
        calculate_execution_behavior(
            [], mistake_tags=["None"], max_trades_day=5, max_trades_week=20,
            losing_streak_alert=0,
        )


def test_dashboard_date_comparisons_match_workbook_population_and_verdict_rules():
    trades = [
        DashboardComparisonTrade(
            "pb-1", "BACKTEST", "TAKEN",
            Decimal("200"), Decimal("2"), Decimal("1"),
        ),
        DashboardComparisonTrade(
            "pb-1", "FORWARD_TEST", "MISSED",
            Decimal("-100"), Decimal("-1"), None,
        ),
        DashboardComparisonTrade(
            "pb-1", "BACKTEST", "MISSED",
            Decimal("100"), Decimal("1"), Decimal("0.5"),
        ),
        DashboardComparisonTrade(
            "pb-2", "FORWARD_TEST", "TAKEN",
            Decimal("-50"), Decimal("-1"), Decimal("0.2"),
        ),
    ]
    playbooks = [
        DashboardComparisonPlaybook("pb-1", "Primary", False),
        DashboardComparisonPlaybook("pb-2", "Archived", True),
        DashboardComparisonPlaybook("pb-3", "Empty", False),
    ]

    result = calculate_dashboard_date_comparisons(
        trades,
        playbooks,
        min_playbook_sample=3,
        min_breakdown_sample=3,
    )

    primary = result["playbooks"][0]
    assert primary["trades"] == 3
    assert primary["win_rate"] == Decimal("0.6666666666666666666666666667")
    assert primary["net_pl"] == Decimal("200")
    assert primary["average_pl"] == Decimal(
        "66.66666666666666666666666667"
    )
    assert primary["average_r"] == Decimal(
        "0.6666666666666666666666666667"
    )
    assert primary["profit_factor"] == Decimal("3")
    assert primary["average_adherence"] == Decimal("0.75")
    assert primary["verdict"] == "Positive, not yet significant"
    assert primary["t_stat"] is not None

    assert result["playbooks"][1]["is_archived"] is True
    assert result["playbooks"][1]["verdict"] == "Too early (1/3 trades)"
    assert result["playbooks"][2]["trades"] == 0
    assert result["playbooks"][2]["profit_factor"] is None
    assert result["playbooks"][2]["verdict"] == "No trades yet"

    backtest = result["phases"][0]
    assert backtest["trades"] == 2
    assert backtest["net_pl"] == Decimal("300")
    assert backtest["profit_factor"] == "no losses"
    assert backtest["average_adherence"] == Decimal("0.75")
    assert backtest["flag"] == "low sample"

    forward = result["phases"][1]
    assert forward["trades"] == 2
    assert forward["net_pl"] == Decimal("-150")
    assert forward["profit_factor"] == Decimal("0")
    assert forward["flag"] == "low sample"

    taken = result["statuses"][0]
    assert taken["trades"] == 2
    assert taken["net_pl"] == Decimal("150")
    assert taken["profit_factor"] == Decimal("4")
    assert taken["flag"] == "low sample"

    missed = result["statuses"][1]
    assert missed["trades"] == 2
    assert missed["net_pl"] == Decimal("0")
    assert missed["profit_factor"] == Decimal("1")
    assert missed["average_adherence"] == Decimal("0.5")


def test_dashboard_date_comparisons_validate_population_and_thresholds():
    playbooks = [DashboardComparisonPlaybook("pb-1", "Primary", False)]
    row = DashboardComparisonTrade(
        "pb-1", "BACKTEST", "TAKEN",
        Decimal("1"), Decimal("1"), None,
    )
    with pytest.raises(ValueError, match="positive integer"):
        calculate_dashboard_date_comparisons(
            [row], playbooks, min_playbook_sample=0
        )
    with pytest.raises(ValueError, match="known Playbook"):
        calculate_dashboard_date_comparisons(
            [DashboardComparisonTrade(
                "missing", "BACKTEST", "TAKEN",
                Decimal("1"), Decimal("1"), None,
            )],
            playbooks,
        )


def test_dashboard_date_comparisons_keep_missing_phase_in_other_populations():
    trade = DashboardComparisonTrade(
        "pb-1", None, "TAKEN",
        Decimal("10"), Decimal("1"), None,
    )
    result = calculate_dashboard_date_comparisons(
        [trade],
        [DashboardComparisonPlaybook("pb-1", "Primary", False)],
    )

    assert result["playbooks"][0]["trades"] == 1
    assert [row["trades"] for row in result["phases"]] == [0, 0]
    assert result["statuses"][0]["trades"] == 1


def test_dashboard_date_comparison_playbook_t_stat_verdict_boundaries():
    playbook = DashboardComparisonPlaybook("pb-1", "Primary", False)
    strong_rows = [
        DashboardComparisonTrade(
            "pb-1", "BACKTEST", "TAKEN",
            Decimal(str(value * 10)), Decimal(str(value)), None,
        )
        for value in (1, 2, 3)
    ]
    strong = calculate_dashboard_date_comparisons(
        strong_rows, [playbook], min_playbook_sample=3
    )["playbooks"][0]
    assert strong["t_stat"] >= Decimal("2")
    assert strong["verdict"] == "Positive edge – significant"

    constant_rows = [
        DashboardComparisonTrade(
            "pb-1", "BACKTEST", "TAKEN",
            Decimal("10"), Decimal("1"), None,
        )
        for _ in range(3)
    ]
    constant = calculate_dashboard_date_comparisons(
        constant_rows, [playbook], min_playbook_sample=3
    )["playbooks"][0]
    assert constant["t_stat"] is None
    assert constant["verdict"] == "Positive, not yet significant"


def test_dashboard_entity_breakdowns_match_instrument_direction_concept_and_time_rules(
):
    trades = [
        DashboardBreakdownTrade(
            symbol_key="EURUSD",
            direction="LONG",
            trade_date="2026-11-23",
            entry_time="06:59",
            time_of_day_eligible=True,
            net_pl=Decimal("20"),
            r_multiple=Decimal("1"),
            adherence=Decimal("1"),
            concept_ids=("C01",),
        ),
        DashboardBreakdownTrade(
            symbol_key="XAUUSD",
            direction="SHORT",
            trade_date="2026-11-24",
            entry_time="07:00",
            time_of_day_eligible=True,
            net_pl=Decimal("-10"),
            r_multiple=Decimal("-0.5"),
            adherence=Decimal("0.5"),
            concept_ids=("C02",),
        ),
        DashboardBreakdownTrade(
            symbol_key="EURUSD",
            direction="LONG",
            trade_date="2026-11-25",
            entry_time=None,
            time_of_day_eligible=False,
            net_pl=Decimal("0"),
            r_multiple=Decimal("0"),
            adherence=None,
            concept_ids=(),
        ),
    ]
    result = calculate_dashboard_entity_breakdowns(
        trades,
        instruments=[
            DashboardBreakdownInstrument("EURUSD", "EURUSD"),
            DashboardBreakdownInstrument("XAUUSD", "XAUUSD"),
            DashboardBreakdownInstrument("GBPUSD", "GBPUSD"),
        ],
        concepts=[
            DashboardBreakdownConcept("C01", "Structure", "REQUIRED", False),
            DashboardBreakdownConcept("C02", "Liquidity", "ANY_OF", False),
            DashboardBreakdownConcept("C03", "Archived tag", "TAG", True),
        ],
        sessions=[
            DashboardBreakdownSession("SESSION01", "Asia", 0),
            DashboardBreakdownSession("SESSION02", "London", 7),
            DashboardBreakdownSession("SESSION03", "New York", 13),
            DashboardBreakdownSession("SESSION04", "After-hours", 21),
        ],
        min_breakdown_sample=2,
    )

    eurusd = result["instruments"][0]
    assert eurusd["trades"] == 2
    assert eurusd["net_pl"] == Decimal("20")
    assert eurusd["win_rate"] == Decimal("0.5")
    assert eurusd["profit_factor"] == "no losses"
    assert eurusd["average_adherence"] == Decimal("1")
    assert eurusd["flag"] is None
    assert result["instruments"][1]["trades"] == 1
    assert result["instruments"][1]["profit_factor"] == Decimal("0")
    assert result["instruments"][1]["flag"] == "low sample"
    assert result["instruments"][2]["trades"] == 0
    assert result["instruments"][2]["net_pl"] is None

    assert [row["trades"] for row in result["directions"]] == [2, 1]
    assert result["directions"][0]["direction"] == "LONG"
    assert result["directions"][1]["direction"] == "SHORT"

    structure = result["concepts"][0]
    assert structure["is_archived"] is False
    assert structure["present"] == {
        "trades": 1, "win_rate": Decimal("1"), "average_r": Decimal("1"),
    }
    assert structure["not_present"] == {
        "trades": 2, "win_rate": Decimal("0"), "average_r": Decimal("-0.25"),
    }
    assert structure["average_r_difference"] == Decimal("1.25")
    assert structure["flag"] == "low sample"

    archived = result["concepts"][2]
    assert archived["is_archived"] is True
    assert archived["present"]["trades"] == 0
    assert archived["not_present"]["trades"] == 3
    assert archived["average_r_difference"] is None
    assert archived["flag"] == "low sample"

    assert [row["trades"] for row in result["sessions"]] == [1, 1, 0, 0]
    assert result["sessions"][0]["session"] == "Asia"
    assert result["sessions"][1]["session"] == "London"
    assert [row["trades"] for row in result["weekdays"]] == [1, 1, 1, 0, 0, 0, 0]
    assert result["weekdays"][0]["weekday_number"] == 1
    assert result["weekdays"][1]["weekday"] == "Tuesday"
    assert result["entry_hours"][6]["trades"] == 1
    assert result["entry_hours"][7]["trades"] == 1
    assert result["entry_hours"][8]["trades"] == 0


def test_dashboard_entity_breakdowns_validate_session_boundaries_and_sample():
    instruments = [DashboardBreakdownInstrument("EURUSD", "EURUSD")]
    concepts = [DashboardBreakdownConcept("C01", "Structure", "REQUIRED", False)]
    valid_sessions = [
        DashboardBreakdownSession("SESSION01", "Asia", 0),
        DashboardBreakdownSession("SESSION02", "London", 7),
        DashboardBreakdownSession("SESSION03", "New York", 13),
        DashboardBreakdownSession("SESSION04", "After-hours", 21),
    ]
    with pytest.raises(ValueError, match="positive integer"):
        calculate_dashboard_entity_breakdowns(
            [], instruments=instruments, concepts=concepts,
            sessions=valid_sessions, min_breakdown_sample=0,
        )
    with pytest.raises(ValueError, match="ascending hours"):
        calculate_dashboard_entity_breakdowns(
            [], instruments=instruments, concepts=concepts,
            sessions=[
                DashboardBreakdownSession("SESSION01", "Asia", 0),
                DashboardBreakdownSession("SESSION02", "London", 13),
                DashboardBreakdownSession("SESSION03", "New York", 7),
                DashboardBreakdownSession("SESSION04", "After-hours", 21),
            ],
        )


def test_aggregate_equity_vector_preserves_row_by_row_values():
    from backend.app.calculations import calculate_equity_curve

    points = calculate_equity_curve(
        starting_balance="10000",
        net_pl_values=["400", "-200", "0", "200", "-200"],
        included=[True, True, True, True, True],
    )

    assert [point.equity for point in points] == [
        Decimal("10400"), Decimal("10200"), Decimal("10200"),
        Decimal("10400"), Decimal("10200"),
    ]
    assert [point.peak_equity for point in points] == [
        Decimal("10400"), Decimal("10400"), Decimal("10400"),
        Decimal("10400"), Decimal("10400"),
    ]
    assert [point.drawdown for point in points] == [
        Decimal("0"), Decimal("-200"), Decimal("-200"),
        Decimal("0"), Decimal("-200"),
    ]
    assert [point.streak for point in points] == [1, -1, 0, 1, -1]


def test_negative_mean_t_stat_preserves_sign_and_playbook_verdict():
    r_values = [Decimal("-1"), Decimal("-1"), Decimal("-4")]
    aggregate = calculate_trade_aggregates(
        [
            _aggregate_trade("-100", "-1"),
            _aggregate_trade("-100", "-1"),
            _aggregate_trade("-400", "-4"),
        ],
        starting_balance="1000",
        min_sample=3,
    )

    assert aggregate.average_r == Decimal("-2")
    assert aggregate.standard_deviation_r == Decimal("3").sqrt()
    assert aggregate.t_stat == Decimal("-2")
    assert abs(aggregate.t_stat) == Decimal("2")

    comparison = calculate_dashboard_date_comparisons(
        [
            DashboardComparisonTrade(
                "pb-1", "BACKTEST", "TAKEN",
                value * Decimal("100"), value, None,
            )
            for value in r_values
        ],
        [DashboardComparisonPlaybook("pb-1", "Primary", False)],
        min_playbook_sample=3,
    )["playbooks"][0]

    assert comparison["t_stat"] == Decimal("-2")
    assert comparison["verdict"] == "No edge / negative"


def test_dashboard_session_boundaries_match_literal_local_hour_vector():
    boundary_cases = [
        "00:00", "06:59", "07:00", "12:59",
        "13:00", "20:59", "21:00", "23:59",
    ]
    trades = [
        DashboardBreakdownTrade(
            symbol_key="EURUSD",
            direction="LONG",
            trade_date="2026-11-23",
            entry_time=entry_time,
            time_of_day_eligible=True,
            net_pl=Decimal(str(index)),
            r_multiple=Decimal("1"),
            adherence=None,
            concept_ids=(),
        )
        for index, entry_time in enumerate(boundary_cases, start=1)
    ]

    result = calculate_dashboard_entity_breakdowns(
        trades,
        instruments=[DashboardBreakdownInstrument("EURUSD", "EURUSD")],
        concepts=[],
        sessions=[
            DashboardBreakdownSession("SESSION01", "Asia", 0),
            DashboardBreakdownSession("SESSION02", "London", 7),
            DashboardBreakdownSession("SESSION03", "New York", 13),
            DashboardBreakdownSession("SESSION04", "After-hours", 21),
        ],
        min_breakdown_sample=1,
    )

    assert [
        (row["session"], row["trades"], row["net_pl"])
        for row in result["sessions"]
    ] == [
        ("Asia", 2, Decimal("3")),
        ("London", 2, Decimal("7")),
        ("New York", 2, Decimal("11")),
        ("After-hours", 2, Decimal("15")),
    ]
    assert [
        result["entry_hours"][int(entry_time[:2])]["trades"]
        for entry_time in boundary_cases
    ] == [1] * 8


def test_generate_target_ladder_keeps_defaults_and_adds_each_missing_whole_r():
    defaults = ("1", "1.5", "2", "3", "4")
    assert tuple(map(str, generate_target_ladder([]))) == defaults
    assert tuple(map(str, generate_target_ladder(["4.999"]))) == defaults
    assert tuple(map(str, generate_target_ladder(["5"]))) == defaults + ("5",)
    assert tuple(map(str, generate_target_ladder(["7"]))) == (
        "1", "1.5", "2", "3", "4", "5", "6", "7"
    )
    assert tuple(map(str, generate_target_ladder(["7.76"]))) == (
        "1", "1.5", "2", "3", "4", "5", "6", "7"
    )


def test_generate_target_ladder_uses_maximum_recorded_mfe_and_ignores_missing_or_negative():
    targets = generate_target_ladder([None, "-1", "6.4", "7.76", "5.2"])
    assert tuple(map(str, targets)) == (
        "1", "1.5", "2", "3", "4", "5", "6", "7"
    )


def test_generate_target_ladder_does_not_round_up_fractional_maximum_mfe():
    assert tuple(map(str, generate_target_ladder(["6.999999"]))) == (
        "1", "1.5", "2", "3", "4", "5", "6"
    )


def test_generate_target_ladder_rejects_invalid_mfe_values():
    with pytest.raises(ValueError, match="MFE R"):
        generate_target_ladder(["not-a-number"])


def test_monthly_r_calendar_aggregates_daily_r_and_sunday_first_week_totals():
    from backend.app.calculations import calculate_monthly_r_calendar

    result = calculate_monthly_r_calendar([
        ("2026-11-01", "2"),
        ("2026-11-01", "-1"),
        ("2026-11-08", "0"),
        ("2026-12-01", "1.5"),
    ])

    assert result == [
        {
            "month": "2026-11",
            "days": [
                {"date": "2026-11-01", "net_r": Decimal("1"), "trade_count": 2},
                {"date": "2026-11-08", "net_r": Decimal("0"), "trade_count": 1},
            ],
            "weeks": [
                {"week_index": 0, "net_r": Decimal("1"), "trade_count": 2},
                {"week_index": 1, "net_r": Decimal("0"), "trade_count": 1},
            ],
        },
        {
            "month": "2026-12",
            "days": [
                {"date": "2026-12-01", "net_r": Decimal("1.5"), "trade_count": 1},
            ],
            "weeks": [
                {"week_index": 0, "net_r": Decimal("1.5"), "trade_count": 1},
            ],
        },
    ]


def test_monthly_r_calendar_preserves_zero_and_empty_populations():
    from backend.app.calculations import calculate_monthly_r_calendar

    assert calculate_monthly_r_calendar([]) == []
    assert calculate_monthly_r_calendar([("2026-11-02", "0")]) == [
        {
            "month": "2026-11",
            "days": [
                {"date": "2026-11-02", "net_r": Decimal("0"), "trade_count": 1},
            ],
            "weeks": [
                {"week_index": 0, "net_r": Decimal("0"), "trade_count": 1},
            ],
        },
    ]


@pytest.mark.parametrize(
    ("trades", "message"),
    [
        (["2026-11-01", "1"], "date/R pair"),
        ([("2026-11-31", "1")], "YYYY-MM-DD"),
        ([("2026-11-01", 1.0)], "decimal string"),
    ],
)
def test_monthly_r_calendar_rejects_malformed_inputs(trades, message):
    from backend.app.calculations import calculate_monthly_r_calendar

    with pytest.raises(ValueError, match=message):
        calculate_monthly_r_calendar(trades)


def test_cumulative_r_curve_matches_ordered_drawdown_reference_vector():
    result = calculate_cumulative_r_curve([
        Decimal("2"), Decimal("-1"), Decimal("0"), Decimal("1"), Decimal("-4"),
    ])

    assert [point.trade_index for point in result.points] == [1, 2, 3, 4, 5]
    assert [point.cumulative_r for point in result.points] == [
        Decimal("2"), Decimal("1"), Decimal("1"), Decimal("2"), Decimal("-2"),
    ]
    assert [point.peak_r for point in result.points] == [
        Decimal("2"), Decimal("2"), Decimal("2"), Decimal("2"), Decimal("2"),
    ]
    assert [point.drawdown_r for point in result.points] == [
        Decimal("0"), Decimal("-1"), Decimal("-1"), Decimal("0"), Decimal("-4"),
    ]
    assert result.peak_r == Decimal("2")
    assert result.max_drawdown_r == Decimal("4")


def test_cumulative_r_curve_empty_and_invalid_values():
    empty = calculate_cumulative_r_curve([])
    assert empty.points == ()
    assert empty.peak_r == Decimal("0")
    assert empty.max_drawdown_r == Decimal("0")
    with pytest.raises(ValueError):
        calculate_cumulative_r_curve([1.0])
    with pytest.raises(ValueError):
        calculate_cumulative_r_curve([Decimal("NaN")])


def test_daily_r_series_sorts_dates_and_retains_zero_r_days():
    result = calculate_daily_r_series([
        ("2026-01-03", "2"),
        ("2026-01-01", "1"),
        ("2026-01-02", "-1"),
        ("2026-01-01", "-1"),
        ("2026-01-02", "0"),
    ])

    assert [
        (point.trade_date, point.net_r, point.trade_count) for point in result
    ] == [
        ("2026-01-01", Decimal("0"), 2),
        ("2026-01-02", Decimal("-1"), 2),
        ("2026-01-03", Decimal("2"), 1),
    ]


@pytest.mark.parametrize(
    ("trades", "message"),
    [
        ([["2026-01-01", "1"]], "date/R pair"),
        ([("20260101", "1")], "canonical YYYY-MM-DD"),
        ([("2026-01-01", 1.0)], "decimal string"),
        ([("2026-01-01", "NaN")], "finite"),
    ],
)
def test_daily_r_series_rejects_malformed_inputs(trades, message):
    with pytest.raises(ValueError, match=message):
        calculate_daily_r_series(trades)


def test_dashboard_verdict_matches_sample_edge_and_t_stat_boundaries():
    empty = calculate_trade_aggregates([], starting_balance="1000", min_sample=3)
    assert calculate_dashboard_verdict(empty, min_sample=3) == {
        "code": "NO_TRADES",
        "label": "No trades yet",
        "detail": "Log a trade to start",
    }

    below = calculate_trade_aggregates(
        [_aggregate_trade("100", "1"), _aggregate_trade("100", "2")],
        starting_balance="1000", min_sample=3,
    )
    assert calculate_dashboard_verdict(below, min_sample=3) == {
        "code": "TOO_EARLY",
        "label": "Too early to judge",
        "detail": "2 of 3 trades logged",
    }

    significant = calculate_trade_aggregates(
        [_aggregate_trade("100", "1"), _aggregate_trade("100", "1"),
         _aggregate_trade("400", "4")],
        starting_balance="1000", min_sample=3,
    )
    assert significant.t_stat == Decimal("2")
    assert calculate_dashboard_verdict(significant, min_sample=3) == {
        "code": "POSITIVE_SIGNIFICANT",
        "label": "Positive edge, significant",
        "detail": "t-stat 2 (2.0 is a rule-of-thumb threshold, not proof)",
    }

    zero_variance = calculate_trade_aggregates(
        [_aggregate_trade("100", "1"), _aggregate_trade("100", "1"),
         _aggregate_trade("100", "1")],
        starting_balance="1000", min_sample=3,
    )
    assert calculate_dashboard_verdict(zero_variance, min_sample=3) == {
        "code": "POSITIVE_NOT_SIGNIFICANT",
        "label": "Positive, not yet significant",
        "detail": "t-stat 0, needs 2.0 (rule-of-thumb only)",
    }


def test_dashboard_verdict_requires_profit_factor_above_one():
    metrics = calculate_trade_aggregates(
        [_aggregate_trade("100", "2"), _aggregate_trade("-100", "1")],
        starting_balance="1000", min_sample=2,
    )
    assert metrics.average_r == Decimal("1.5")
    assert metrics.profit_factor == Decimal("1")
    assert calculate_dashboard_verdict(metrics, min_sample=2) == {
        "code": "NO_EDGE",
        "label": "No edge so far",
        "detail": "expectancy +1.5R",
    }


def test_dashboard_expectancy_card_components_match_reference_formula():
    trades = [
        _aggregate_trade("400", "2"),
        _aggregate_trade("-200", "-1"),
        _aggregate_trade("0", "0"),
        _aggregate_trade("200", "1"),
        _aggregate_trade("-200", "-1"),
    ]
    metrics = calculate_trade_aggregates(trades, starting_balance="10000")
    risk_reward = calculate_trade_risk_reward([
        TradeRiskRewardInput(item.net_pl, item.r_multiple, None, None, None)
        for item in trades
    ])

    assert calculate_dashboard_expectancy(metrics, risk_reward) == {
        "expectancy_r": Decimal("0.2"),
        "winners_add_r": Decimal("0.6"),
        "losers_take_r": Decimal("0.4"),
        "next_100_trades_r": Decimal("20.0"),
        "break_even_win_rate": Decimal("0.4"),
    }


def test_dashboard_expectancy_card_empty_population_is_undefined():
    metrics = calculate_trade_aggregates([], starting_balance="10000")
    risk_reward = calculate_trade_risk_reward([])
    assert calculate_dashboard_expectancy(metrics, risk_reward) == {
        "expectancy_r": None,
        "winners_add_r": None,
        "losers_take_r": None,
        "next_100_trades_r": None,
        "break_even_win_rate": None,
    }


def test_dashboard_expectancy_rejects_mismatched_trade_populations():
    metrics = calculate_trade_aggregates(
        [_aggregate_trade("100", "1")], starting_balance="10000"
    )
    with pytest.raises(ValueError, match="same eligible Trade population"):
        calculate_dashboard_expectancy(metrics, calculate_trade_risk_reward([]))

