import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ReportsPage from "./ReportsPage";
import type { DashboardFilters } from "./dashboardFilters";

const filters:DashboardFilters={playbook_id:"",from_date:"",to_date:"",phase:"",status:""};
const summary={trades:2,win_rate:"0.5",net_pl:"100",average_pl:"50",average_r:"0.5",profit_factor:"2",average_adherence:"0.8",flag:"low sample"};
const metrics={
 net_r:"1",trade_count:2,wins:1,losses:1,breakeven:0,win_rate:"0.5",loss_rate:"0.5",
 gross_profit:"200",gross_loss:"100",net_pl:"100",average_net_pl:"50",average_win_pl:"200",average_loss_pl:"-100",
 payoff_ratio:"2",expectancy_pl:"50",largest_win:"200",largest_loss:"-100",average_r:"0.5",standard_deviation_r:"1",t_stat:"0.7",return_on_starting_balance:"0.01",
 current_equity:"10100",peak_equity:"10200",current_drawdown:"100",current_drawdown_pct:"0.0098",max_drawdown:"150",max_drawdown_pct:"0.0147",recovery_factor:"0.6667",
 equity_curve:[{trade_index:1,equity:"10200",drawdown_pct:"0"},{trade_index:2,equity:"10100",drawdown_pct:"-0.018"}],
 risk_reward:{average_winner_r:"2",average_loser_r:"-1",realized_reward_risk:"2",average_mae_winners:"0.2",average_mae_losers:"0.3",average_mfe_winners:"2.5",average_mfe_losers:"0.8",winner_capture_pct:"0.8",losers_mfe_at_least_1r_pct:"0.25",winners_mae_at_least_half_r_pct:"0.1",trades_with_both_excursions:1,eligible_trade_count:2},
 execution_behavior:{
  kpis:{average_rule_adherence:"0.8",plan_followed_rate:"0.5",plan_followed_count:1,day_win_rate:"0.5",max_win_streak:2,max_loss_streak:1,days_traded:2,weeks_traded:1,average_trades_per_day:"1",most_trades_in_one_day:1,most_trades_in_one_week:2,days_over_daily_limit:1,weeks_over_weekly_limit:0,best_day_net_pl:"200",worst_day_net_pl:"-100",winning_days:1,losing_days:1,trades_with_mistake_tag:1,mistake_tag_share:"0.5",full_screenshot_evidence_trades:1,full_screenshot_evidence_share:"0.5",trades_with_veto:1,backtest_trades:1,forward_test_trades:1,current_streak:-1},
  plan_followed_comparison:{followed:summary,not_followed:{...summary,trades:0,win_rate:null,net_pl:null,average_pl:null,average_r:null,profit_factor:null,average_adherence:null}},
  adherence_bands:{"100_PERCENT":summary,"75_TO_99":summary,"50_TO_74":{...summary,trades:0,win_rate:null,net_pl:null,average_pl:null,average_r:null,profit_factor:null,average_adherence:null},"BELOW_50":{...summary,trades:0,win_rate:null,net_pl:null,average_pl:null,average_r:null,profit_factor:null,average_adherence:null}},
  mistake_tag_performance:{None:summary,FOMO:summary,Unused:{...summary,trades:0}},
 },
 date_range_comparisons:{playbooks:[{...summary,playbook_id:"pb-1",name:"Reversal",is_archived:false,t_stat:"0.7",verdict:"Too early"},{...summary,playbook_id:"pb-2",name:"Reversal",is_archived:false,t_stat:"1.1",verdict:"Promising"},{...summary,trades:0,playbook_id:"pb-3",name:"Unused",is_archived:false,t_stat:null,verdict:"Too early"}],phases:[{...summary,phase:"BACKTEST"},{...summary,phase:"FORWARD_TEST"}],statuses:[{...summary,status:"TAKEN"},{...summary,status:"MISSED"}]},
 per_entity_breakdowns:{
  instruments:[{...summary,symbol:"EURUSD"}],directions:[{...summary,direction:"LONG"}],
  concepts:[{concept_id:"c-1",name:"Structure bias",role:"REQUIRED",is_archived:false,present:{trades:1,win_rate:"1",average_r:"2"},not_present:{trades:1,win_rate:"0",average_r:"-1"},average_r_difference:"3",flag:"low sample"}],
  sessions:[{...summary,session:"Asia"}],weekdays:[{...summary,weekday:"Monday"}],entry_hours:[{...summary,hour:9},{...summary,hour:10,trades:0}],
 },
};
function response(body:unknown,status=200):Response{return {ok:status>=200&&status<300,status,json:async()=>body} as Response;}
function mockApi(eligible=2){
 const fetchMock=vi.fn(async(input:RequestInfo|URL)=>{
  const url=String(input);
  if(url.startsWith("/api/dashboard/aggregates"))return response({eligible_trade_count:eligible,metrics});
  if(url==="/api/playbooks")return response([{id:"pb-1",name:"Reversal",is_archived:false}]);
  throw new Error("Unexpected request: "+url);
 });
 vi.stubGlobal("fetch",fetchMock);return fetchMock;
}
describe("Reports",()=>{
 beforeEach(()=>{mockApi();});afterEach(()=>{vi.unstubAllGlobals();history.replaceState({}, "","/");});
 it("keeps all 36 Overview stats in four expandable groups and moves the t-stat note to its popover",async()=>{
  const {container}=render(<ReportsPage filters={filters}/>);
  expect(await screen.findByRole("heading",{name:"Your stats"})).toBeTruthy();
  expect(container.querySelectorAll(".reports-stat").length).toBe(36);
  expect(container.querySelectorAll(".reports-overview-group").length).toBe(4);
  expect(screen.getByText("t-stat of average R")).toBeTruthy();
  const tStatHelp=screen.getByText("?").closest("details");
  expect(tStatHelp?.open).toBe(false);
  expect(screen.getByText("Rule-of-thumb only; not proof of a genuine edge.")).not.toBeVisible();
  fireEvent.click(screen.getByText("?"));
  expect(screen.getByText("Rule-of-thumb only; not proof of a genuine edge.")).toBeTruthy();
  expect(screen.getByText("Early data: 2 of 30 trades")).toBeTruthy();
  expect(screen.queryByText("Low sample")).toBeNull();
 });
 it("moves plan, mistake, adherence and role-grouped concepts into Discipline",async()=>{
  render(<ReportsPage filters={filters}/>);fireEvent.click(await screen.findByRole("tab",{name:"Discipline"}));
  expect(screen.getByText("Plan-followed performance")).toBeTruthy();
  expect(screen.getByText("Mistake-tag performance")).toBeTruthy();
  expect(screen.getByText("Rule adherence bands")).toBeTruthy();
  expect(screen.getByText("REQUIRED")).toBeTruthy();
  expect(screen.getByText("Structure bias")).toBeTruthy();
  expect(screen.queryByText("Structure bias (REQUIRED)")).toBeNull();
  expect(screen.getByRole("checkbox",{name:"Show zero-trade tags"})).toBeTruthy();
  expect(screen.queryByText("Unused")).toBeNull();
  fireEvent.click(screen.getByRole("checkbox",{name:"Show zero-trade tags"}));
  expect(screen.getByText("Unused")).toBeTruthy();
 });
 it("moves sessions, weekdays and all 24 entry-hour slots into Timing",async()=>{
  const {container}=render(<ReportsPage filters={filters}/>);fireEvent.click(await screen.findByRole("tab",{name:"Timing"}));
  expect(screen.getByText("Asia")).toBeTruthy();expect(screen.getByText("Monday")).toBeTruthy();
  expect(container.querySelectorAll(".reports-hour-strip > div").length).toBe(24);
  expect(screen.getByText("09:00")).toBeTruthy();expect(screen.queryByText("10:00")).toBeNull();
 });
 it("shows only drawdown and risk/reward in Risk, with negative signs and percent formatting",async()=>{
  render(<ReportsPage filters={filters}/>);fireEvent.click(await screen.findByRole("tab",{name:"Risk"}));
  expect(screen.getByRole("heading",{name:"Drawdown"})).toBeTruthy();
  expect(screen.queryByText("Adherence bands")).toBeNull();
  expect(screen.getByText("-100.00")).toBeTruthy();expect(screen.getByText("-150.00")).toBeTruthy();
  expect(screen.getByText("-1.0%")).toBeTruthy();expect(screen.getByText("-1.5%")).toBeTruthy();
  expect(screen.getByRole("img",{name:"Drawdown percentage history by trade number"})).toBeTruthy();
  expect(screen.getAllByText("-1.8%").length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText(/Excursion magnitude does not establish/)).toBeTruthy();
  expect(screen.getAllByText("Trade # 1").length).toBe(2);
 });
 it("keeps compareRows behavior, removes zero-trade rows, suffixes duplicate names and offers sorting/columns",async()=>{
  render(<ReportsPage filters={filters}/>);fireEvent.click(await screen.findByRole("tab",{name:"Compare"}));
  expect(screen.getByText(/date-range-only population/)).toBeTruthy();
  expect(screen.getByText("Reversal")).toBeTruthy();expect(screen.getByText("Reversal (2)")).toBeTruthy();
  expect(screen.queryByText("Unused")).toBeNull();
  expect(screen.getByText("Columns")).toBeTruthy();
  expect(screen.getByRole("button",{name:/Trades/})).toBeTruthy();
  fireEvent.click(screen.getByRole("tab",{name:"Session"}));expect(screen.getByText("Asia")).toBeTruthy();
  fireEvent.click(screen.getByRole("tab",{name:"Phase"}));expect(screen.getByText("Backtest")).toBeTruthy();
 });
 it("stores the active tab in the URL and supports arrow-key navigation",async()=>{
  history.replaceState({},"","/?tab=Overview");
  render(<ReportsPage filters={filters}/>);
  const tablist=screen.getByRole("tablist",{name:"Report sections"});
  fireEvent.keyDown(tablist,{key:"ArrowRight"});
  expect((await screen.findByRole("tab",{name:"Discipline"})).getAttribute("aria-selected")).toBe("true");
  await waitFor(()=>expect(new URLSearchParams(location.search).get("tab")).toBe("Discipline"));
 });
 it("renders the shared Dashboard filter bar when a change callback is supplied",async()=>{
  const onFiltersChange=vi.fn();
  render(<ReportsPage filters={filters} onFiltersChange={onFiltersChange}/>);
  expect(await screen.findByRole("region",{name:"Dashboard filters"})).toBeTruthy();
  expect(screen.getByLabelText("Playbook")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Status"),{target:{value:"TAKEN"}});
  expect(onFiltersChange).toHaveBeenCalledWith({...filters,status:"TAKEN"});
 });
 it("shows active filters as read-only chips and links back to Dashboard without a callback",async()=>{
  const active:DashboardFilters={playbook_id:"pb-1",from_date:"2026-11-01",to_date:"2026-11-27",phase:"BACKTEST",status:"MISSED"};
  render(<ReportsPage filters={active}/>);
  expect(await screen.findByText("Playbook: pb-1")).toBeTruthy();
  expect(screen.getByText("From: 2026-11-01")).toBeTruthy();
  expect(screen.getByRole("link",{name:"Change on Dashboard"}).getAttribute("href")).toBe("/");
  await waitFor(()=>expect(vi.mocked(fetch).mock.calls.map(([input])=>String(input))).toContain("/api/dashboard/aggregates?playbook_id=pb-1&from_date=2026-11-01&to_date=2026-11-27&phase=BACKTEST&status=MISSED"));
 });
 it("reveals Sample only at the shared threshold and keeps all table cells labelled",async()=>{
  mockApi(30);
  const {container}=render(<ReportsPage filters={filters}/>);
  fireEvent.click(await screen.findByRole("tab",{name:"Timing"}));
  expect(screen.getAllByText("Sample").length).toBeGreaterThan(0);
  expect(screen.getAllByText("Low sample").length).toBeGreaterThan(0);
  expect([...container.querySelectorAll("table")].every(table=>table.querySelectorAll("thead th").length<=7)).toBe(true);
  expect(container.querySelectorAll("td:not([data-label])").length).toBe(0);
 });
 it("shows API errors with a retry action",async()=>{
  const failing=vi.fn(async()=>response({detail:"Reports database unavailable."},503));
  vi.stubGlobal("fetch",failing);render(<ReportsPage filters={filters}/>);
  expect(await screen.findByText("Reports database unavailable.")).toBeTruthy();expect(screen.getByRole("button",{name:"Retry"})).toBeTruthy();
 });
 it("handles an incomplete aggregate payload without crashing",async()=>{
  vi.stubGlobal("fetch",vi.fn(async()=>response({eligible_trade_count:0,metrics:{}})));
  render(<ReportsPage filters={filters}/>);
  expect(await screen.findByText("Report data is unavailable for this response.")).toBeTruthy();
 });
});
