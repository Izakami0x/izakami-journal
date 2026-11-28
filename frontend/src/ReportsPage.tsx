import { useEffect, useMemo, useState } from "react";

type PhaseFilter = "" | "BACKTEST" | "FORWARD_TEST";
type StatusFilter = "" | "TAKEN" | "MISSED";
type ReportsTab = "Overview" | "Market behaviour" | "Risk" | "Compare";
type CompareDimension = "Playbook" | "Symbol" | "Session" | "Direction" | "Phase" | "Status" | "Weekday";
interface ReportsFilters { playbook_id:string; from_date:string; to_date:string; phase:PhaseFilter; status:StatusFilter; }
interface PlaybookOption { id:string; name:string; is_archived:boolean; }
interface Summary { trades:number; win_rate:string|null; net_pl:string|null; average_pl:string|null; average_r:string|null; profit_factor:string|null; average_adherence:string|null; flag?:string|null; }
interface Kpis {
 average_rule_adherence:string|null; plan_followed_rate:string|null; plan_followed_count:number; day_win_rate:string|null;
 max_win_streak:number; max_loss_streak:number; days_traded:number; weeks_traded:number; average_trades_per_day:string|null;
 most_trades_in_one_day:number; most_trades_in_one_week:number; days_over_daily_limit:number; weeks_over_weekly_limit:number;
 best_day_net_pl:string|null; worst_day_net_pl:string|null; winning_days:number; losing_days:number;
 trades_with_mistake_tag:number; mistake_tag_share:string; full_screenshot_evidence_trades:number;
 full_screenshot_evidence_share:string|null; trades_with_veto:number; backtest_trades:number; forward_test_trades:number; current_streak:number;
}
interface RiskReward {
 average_winner_r:string|null; average_loser_r:string|null; realized_reward_risk:string|null;
 average_mae_winners:string|null; average_mae_losers:string|null; average_mfe_winners:string|null; average_mfe_losers:string|null;
 winner_capture_pct:string|null; losers_mfe_at_least_1r_pct:string|null; winners_mae_at_least_half_r_pct:string|null;
 trades_with_both_excursions:number; eligible_trade_count:number;
}
interface EntityRow extends Summary { symbol?:string; direction?:string; session?:string; weekday?:string; hour?:number; }
interface ConceptRow {
 concept_id:string; name:string; role:string; is_archived:boolean;
 present:{trades:number;win_rate:string|null;average_r:string|null};
 not_present:{trades:number;win_rate:string|null;average_r:string|null};
 average_r_difference:string|null; flag:string|null;
}
interface ComparisonRow extends Summary {
 playbook_id?:string; name?:string; is_archived?:boolean; t_stat?:string|null; verdict?:string; phase?:string; status?:string;
}
interface ReportMetrics {
 net_r:string; trade_count:number; profit_factor:string|null; wins:number; losses:number; breakeven:number; win_rate:string|null; loss_rate:string|null;
 gross_profit:string|null; gross_loss:string|null; net_pl:string|null; average_net_pl:string|null; average_win_pl:string|null;
 average_loss_pl:string|null; payoff_ratio:string|null; expectancy_pl:string|null; largest_win:string|null; largest_loss:string|null;
 average_r:string|null; standard_deviation_r:string|null; t_stat:string|null; return_on_starting_balance:string|null;
 current_equity:string|null; peak_equity:string|null; current_drawdown:string|null; current_drawdown_pct:string|null;
 max_drawdown:string|null; max_drawdown_pct:string|null; recovery_factor:string|null;
 equity_curve:{trade_index:number;equity:string;drawdown_pct:string}[];
 risk_reward:RiskReward;
 execution_behavior:{
  kpis:Kpis; plan_followed_comparison:{followed:Summary;not_followed:Summary};
  adherence_bands:Record<string,Summary>; mistake_tag_performance:Record<string,Summary>;
 };
 date_range_comparisons:{
  playbooks:(ComparisonRow&{playbook_id:string;name:string;is_archived:boolean;t_stat:string|null;verdict:string})[];
  phases:(ComparisonRow&{phase:string})[]; statuses:(ComparisonRow&{status:string})[];
 };
 per_entity_breakdowns:{
  instruments:(EntityRow&{symbol:string})[]; directions:(EntityRow&{direction:string})[]; concepts:ConceptRow[];
  sessions:(EntityRow&{session:string})[]; weekdays:(EntityRow&{weekday:string})[]; entry_hours:(EntityRow&{hour:number})[];
 };
}
interface ReportsResponse { eligible_trade_count:number; metrics:ReportMetrics; }
const EMPTY_FILTERS:ReportsFilters={playbook_id:"",from_date:"",to_date:"",phase:"",status:""};

async function readError(response:Response):Promise<string>{
 try{const body:{detail?:unknown}=await response.json();if(typeof body.detail==="string")return body.detail;
  if(Array.isArray(body.detail))return body.detail.map(item=>typeof item==="object"&&item!==null&&"msg" in item?String(item.msg):"Invalid request").join("; ");
 }catch{/* Use the HTTP status when no JSON detail exists. */}
 return "Reports request failed ("+response.status+"). Try again.";
}
function numberText(value:string|number|null|undefined,digits=2):string{
 if(value===null||value===undefined||value==="")return "—";
 if(typeof value==="string"&&!Number.isFinite(Number(value)))return value;
 return new Intl.NumberFormat("en-US",{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(Number(value));
}
function percentText(value:string|null|undefined):string{return value===null||value===undefined?"—":numberText(Number(value)*100,1)+"%";}
function rText(value:string|null|undefined):string{return value===null||value===undefined?"—":numberText(value)+"R";}
function signedRText(value:string|null|undefined):string{
 if(value===null||value===undefined||!Number.isFinite(Number(value)))return "—";
 const n=Number(value);return (n>0?"+":n<0?"−":"")+numberText(Math.abs(n).toString())+"R";
}
function StatList({rows}:{rows:[string,string,string?][]}){
 return <div className="reports-stat-list">{rows.map(([label,value,note])=><div className="reports-stat" key={label}><span>{label}{note&&<small>{note}</small>}</span><strong>{value}</strong></div>)}</div>;
}
function SummaryTable({title,rows,firstColumn="Group"}:{
 title:string;rows:{label:string;summary:Summary;archived?:boolean}[];firstColumn?:string;
}){
 return <article className="edge-card reports-card"><h3>{title}</h3>
  <div className="dashboard-table-wrap"><table className="edge-table reports-table">
   <thead><tr><th>{firstColumn}</th><th>Trades</th><th>Win rate</th><th>Net P/L</th><th>Average P/L</th><th>Avg R</th><th>Profit factor</th><th>Adherence</th><th>Sample</th></tr></thead>
   <tbody>{rows.map(row=><tr key={row.label}><th>{row.label}{row.archived?" (Archived)":""}</th><td>{numberText(row.summary.trades,0)}</td><td>{percentText(row.summary.win_rate)}</td><td>{numberText(row.summary.net_pl)}</td><td>{numberText(row.summary.average_pl)}</td><td>{rText(row.summary.average_r)}</td><td>{numberText(row.summary.profit_factor)}</td><td>{percentText(row.summary.average_adherence)}</td><td>{row.summary.flag??"—"}</td></tr>)}</tbody>
  </table></div>{rows.length===0&&<p className="edge-empty">No eligible records in this group.</p>}
 </article>;
}
function rowsFrom<T extends Summary>(rows:T[],label:(row:T)=>string,archived?:(row:T)=>boolean){
 return rows.map(summary=>({...summary,label:label(summary),archived:archived?.(summary)??false}));
}
function PerformanceTable({title,rows,firstColumn="Group"}:{
 title:string;rows:{label:string;summary:Summary}[];firstColumn?:string;
}){
 return <div className="reports-subsection"><h3>{title}</h3>
  <div className="dashboard-table-wrap"><table className="edge-table reports-table">
   <thead><tr><th>{firstColumn}</th><th>Trades</th><th>Win rate</th><th>Net P/L</th><th>Average P/L</th><th>Average R</th><th>Profit factor</th><th>Average adherence</th><th>Sample</th></tr></thead>
   <tbody>{rows.map(row=><tr key={row.label}><th>{row.label}</th><td>{numberText(row.summary.trades,0)}</td><td>{percentText(row.summary.win_rate)}</td><td>{numberText(row.summary.net_pl)}</td><td>{numberText(row.summary.average_pl)}</td><td>{rText(row.summary.average_r)}</td><td>{numberText(row.summary.profit_factor)}</td><td>{percentText(row.summary.average_adherence)}</td><td>{row.summary.flag??"—"}</td></tr>)}</tbody>
  </table></div>{rows.length===0&&<p className="edge-empty">No eligible records in this group.</p>}
 </div>;
}
function EquitySeries({values,label,valueLabel}:{values:string[];label:string;valueLabel:string}){
 const numbers=values.map(Number).filter(Number.isFinite);
 if(numbers.length<2)return <p className="edge-empty">At least two eligible trades are needed to show this history.</p>;
 const min=Math.min(...numbers),max=Math.max(...numbers),span=max-min||1;
 const points=numbers.map((value,index)=>{
  const x=8+index*584/Math.max(1,numbers.length-1),y=52-((value-min)/span)*42;return x+","+y;
 }).join(" ");
 return <div className="reports-series"><svg viewBox="0 0 600 60" role="img" aria-label={label}>
  <line x1="8" y1="52" x2="592" y2="52" className="reports-series-axis"/><polyline points={points} className="reports-series-line"/>
 </svg><div><span>{valueLabel}</span><b>{numberText(numbers[numbers.length-1])}</b></div></div>;
}

export default function ReportsPage(){
 const [filters,setFilters]=useState<ReportsFilters>(EMPTY_FILTERS);
 const [playbooks,setPlaybooks]=useState<PlaybookOption[]>([]);
 const [playbookError,setPlaybookError]=useState("");
 const [data,setData]=useState<ReportsResponse|null>(null);
 const [requestState,setRequestState]=useState<{key:string;error:string|null}|null>(null);
 const [retry,setRetry]=useState(0);
 const [activeTab,setActiveTab]=useState<ReportsTab>("Overview");
 const [compareDimension,setCompareDimension]=useState<CompareDimension>("Playbook");
 const queryString=useMemo(()=>{
  const query=new URLSearchParams();
  if(filters.playbook_id)query.set("playbook_id",filters.playbook_id);
  if(filters.from_date)query.set("from_date",filters.from_date);
  if(filters.to_date)query.set("to_date",filters.to_date);
  if(filters.phase)query.set("phase",filters.phase);
  if(filters.status)query.set("status",filters.status);
  return query.toString();
 },[filters]);
 const reversedDates=Boolean(filters.from_date&&filters.to_date&&filters.from_date>filters.to_date);
 const requestKey=JSON.stringify([queryString,retry]);
 useEffect(()=>{
  const controller=new AbortController();
  fetch("/api/playbooks",{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error(await readError(response));return response.json() as Promise<PlaybookOption[]>;
  }).then(setPlaybooks).catch((reason:unknown)=>{
   if(reason instanceof Error&&reason.name!=="AbortError")setPlaybookError(reason.message);
  });
  return()=>controller.abort();
 },[]);
 useEffect(()=>{
  if(reversedDates)return;
  const controller=new AbortController();
  fetch("/api/dashboard/aggregates"+(queryString?"?"+queryString:""),{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error(await readError(response));return response.json() as Promise<ReportsResponse>;
  }).then(result=>{if(!controller.signal.aborted){setData(result);setRequestState({key:requestKey,error:null});}})
   .catch((reason:unknown)=>{if(!controller.signal.aborted&&reason instanceof Error&&reason.name!=="AbortError")setRequestState({key:requestKey,error:reason.message});});
  return()=>controller.abort();
 },[queryString,requestKey,reversedDates]);
 const activeFilters=useMemo(()=>{
  const entries:string[]=[];
  if(filters.playbook_id)entries.push("Playbook: "+(playbooks.find(item=>item.id===filters.playbook_id)?.name??filters.playbook_id));
  if(filters.from_date)entries.push("From: "+filters.from_date);
  if(filters.to_date)entries.push("To: "+filters.to_date);
  if(filters.phase)entries.push("Phase: "+(filters.phase==="BACKTEST"?"Backtest":"Forward test"));
  if(filters.status)entries.push("Status: "+(filters.status==="TAKEN"?"Taken":"Missed"));
  return entries;
 },[filters,playbooks]);
 const metrics=data?.metrics,kpis=metrics?.execution_behavior?.kpis;
 const isLoading=!reversedDates&&requestState?.key!==requestKey;
 const error=requestState?.key===requestKey?requestState.error??"":"";
 const canRender=Boolean(kpis&&metrics?.per_entity_breakdowns&&metrics?.date_range_comparisons&&metrics?.risk_reward);
 const compareRows=useMemo(()=>{
  if(!metrics)return [];
  switch(compareDimension){
   case "Playbook":return rowsFrom(metrics.date_range_comparisons.playbooks,row=>row.name,row=>row.is_archived);
   case "Symbol":return rowsFrom(metrics.per_entity_breakdowns.instruments,row=>row.symbol);
   case "Session":return rowsFrom(metrics.per_entity_breakdowns.sessions,row=>row.session);
   case "Direction":return rowsFrom(metrics.per_entity_breakdowns.directions,row=>row.direction);
   case "Phase":return rowsFrom(metrics.date_range_comparisons.phases,row=>row.phase==="BACKTEST"?"Backtest":"Forward test");
   case "Status":return rowsFrom(metrics.date_range_comparisons.statuses,row=>row.status==="TAKEN"?"Taken":"Missed");
   case "Weekday":return rowsFrom(metrics.per_entity_breakdowns.weekdays,row=>row.weekday);
  }
 },[metrics,compareDimension]);
 const overviewRows:[string,string,string?][] = metrics&&kpis?[
  ["Net P/L",numberText(metrics.net_pl)],["Total Net R",signedRText(metrics.net_r)],
  ["Counted trades",numberText(metrics.trade_count,0)],["Winners / losers / breakeven",metrics.wins+" / "+metrics.losses+" / "+metrics.breakeven],
  ["Trade win rate",percentText(metrics.win_rate)],["Loss rate",percentText(metrics.loss_rate)],
  ["Gross profit",numberText(metrics.gross_profit)],["Gross loss (magnitude)",numberText(metrics.gross_loss)],
  ["Average net P/L",numberText(metrics.average_net_pl)],["Average win / loss P/L",numberText(metrics.average_win_pl)+" / "+numberText(metrics.average_loss_pl)],
  ["Largest win / loss",numberText(metrics.largest_win)+" / "+numberText(metrics.largest_loss)],
  ["Profit factor",numberText(metrics.profit_factor)],["Payoff ratio",numberText(metrics.payoff_ratio)],
  ["Expectancy (R)",rText(metrics.average_r)],["Expectancy (P/L)",numberText(metrics.expectancy_pl)],
  ["R standard deviation",numberText(metrics.standard_deviation_r)],
  ["t-stat of average R",numberText(metrics.t_stat),"Rule-of-thumb only; not proof of a genuine edge."],
  ["Return on starting balance",percentText(metrics.return_on_starting_balance)],
  ["Average winning R",rText(metrics.risk_reward.average_winner_r)],["Average losing R",rText(metrics.risk_reward.average_loser_r)],
  ["Realized reward / risk",numberText(metrics.risk_reward.realized_reward_risk)],
  ["Average rule adherence",percentText(kpis.average_rule_adherence)],
  ["Plan-followed rate / count",percentText(kpis.plan_followed_rate)+" / "+numberText(kpis.plan_followed_count,0)],
  ["Day win rate",percentText(kpis.day_win_rate)],["Winning / losing days",kpis.winning_days+" / "+kpis.losing_days],
  ["Days / weeks traded",kpis.days_traded+" / "+kpis.weeks_traded],
  ["Best / worst day net P/L",numberText(kpis.best_day_net_pl)+" / "+numberText(kpis.worst_day_net_pl)],
  ["Maximum win / loss streak",kpis.max_win_streak+" / "+kpis.max_loss_streak],["Current streak",numberText(kpis.current_streak,0)],
  ["Average trades per day",numberText(kpis.average_trades_per_day)],
  ["Most trades in one day / week",kpis.most_trades_in_one_day+" / "+kpis.most_trades_in_one_week],
  ["Days / weeks over limits",kpis.days_over_daily_limit+" / "+kpis.weeks_over_weekly_limit],
  ["Mistake-tagged trades / share",kpis.trades_with_mistake_tag+" / "+percentText(kpis.mistake_tag_share)],
  ["Full-evidence trades / share",kpis.full_screenshot_evidence_trades+" / "+percentText(kpis.full_screenshot_evidence_share)],
  ["Trades with veto",numberText(kpis.trades_with_veto,0)],
  ["Backtest / forward-test trades",kpis.backtest_trades+" / "+kpis.forward_test_trades],
 ]:[];
 const standardRows=(rows:EntityRow[],label:(row:EntityRow)=>string)=>rows.map(row=>({label:label(row),summary:row}));
 return <div className="edge-dashboard edge-reports">
  <section className="edge-filter-bar" aria-label="Reports filters">
   <label><span>Playbook</span><select value={filters.playbook_id} onChange={event=>setFilters(current=>({...current,playbook_id:event.target.value}))}><option value="">All playbooks</option>{playbooks.map(item=><option key={item.id} value={item.id}>{item.name}{item.is_archived?" (Archived)":""}</option>)}</select></label>
   <label><span>Phase</span><select value={filters.phase} onChange={event=>setFilters(current=>({...current,phase:event.target.value as PhaseFilter}))}><option value="">All phases</option><option value="BACKTEST">Backtest</option><option value="FORWARD_TEST">Forward test</option></select></label>
   <label><span>Status</span><select value={filters.status} onChange={event=>setFilters(current=>({...current,status:event.target.value as StatusFilter}))}><option value="">All setups</option><option value="TAKEN">Taken</option><option value="MISSED">Missed</option></select></label>
   <label><span>From</span><input type="date" value={filters.from_date} onChange={event=>setFilters(current=>({...current,from_date:event.target.value}))}/></label>
   <label><span>To</span><input type="date" value={filters.to_date} onChange={event=>setFilters(current=>({...current,to_date:event.target.value}))}/></label>
   <button type="button" onClick={()=>setFilters(EMPTY_FILTERS)} disabled={!activeFilters.length}>Reset</button>
  </section>
  {reversedDates&&<p className="dashboard-error" role="alert">From date must not be later than To date.</p>}
  {playbookError&&<p className="dashboard-note" role="status">Playbook options could not be loaded: {playbookError}</p>}
  {activeFilters.length>0&&<div className="edge-active-filters" aria-label="Active filters">{activeFilters.map(filter=><span key={filter}>{filter}</span>)}</div>}
  <div className="reports-context"><span>{data?data.eligible_trade_count+" eligible trades in the current filtered population":"Reports use the same filters as Dashboard."}</span><span>Workbook-backed statistics · API-calculated</span></div>
  <div className="reports-tabs" role="tablist" aria-label="Report sections">
   {(["Overview","Market behaviour","Risk","Compare"] as ReportsTab[]).map(tab=><button key={tab} type="button" role="tab" aria-selected={activeTab===tab} className={activeTab===tab?"active":""} onClick={()=>setActiveTab(tab)}>{tab}</button>)}
  </div>
  {isLoading&&<div className="dashboard-state" role="status">Loading report data…</div>}
  {!isLoading&&error&&<div className="dashboard-state dashboard-state-error" role="alert"><strong>Report data unavailable</strong><p>{error}</p><button className="dashboard-reset" type="button" onClick={()=>setRetry(value=>value+1)}>Retry</button></div>}
  {!isLoading&&!error&&!reversedDates&&data&&!canRender&&<div className="dashboard-state" role="status">Report data is unavailable for this response.</div>}
  {!isLoading&&!error&&!reversedDates&&data&&canRender&&metrics&&kpis&&<>
   {activeTab==="Overview"&&<section className="edge-card reports-card" aria-label="Detailed workbook statistics">
    <div className="reports-card-heading"><div><span>01 / OVERVIEW</span><h2>Your stats</h2></div><small>{data.eligible_trade_count} eligible trades</small></div>
    <StatList rows={overviewRows}/>
    <PerformanceTable title="Plan-followed performance" rows={[
     {label:"Plan followed",summary:metrics.execution_behavior.plan_followed_comparison.followed},
     {label:"Plan not followed",summary:metrics.execution_behavior.plan_followed_comparison.not_followed},
    ]}/>
    <PerformanceTable title="Mistake-tag performance" firstColumn="Mistake tag" rows={Object.entries(metrics.execution_behavior.mistake_tag_performance).map(([label,summary])=>({label:label==="None"?"No mistake tag":label,summary}))}/>
   </section>}
   {activeTab==="Market behaviour"&&<section className="reports-grid" aria-label="Market behaviour reports">
    <SummaryTable title="By session" firstColumn="Session" rows={standardRows(metrics.per_entity_breakdowns.sessions,row=>row.session)}/>
    <SummaryTable title="By weekday" firstColumn="Weekday" rows={standardRows(metrics.per_entity_breakdowns.weekdays,row=>row.weekday)}/>
    <div className="reports-full"><SummaryTable title="By entry hour" firstColumn="Entry hour" rows={standardRows(metrics.per_entity_breakdowns.entry_hours,row=>String(row.hour).padStart(2,"0")+":00")}/></div>
    <div className="reports-full"><article className="edge-card reports-card"><h3>Concept contribution · observational, not causal</h3>
     <div className="dashboard-table-wrap"><table className="edge-table reports-table"><thead><tr><th>Concept</th><th>Present trades</th><th>Present win rate</th><th>Present avg R</th><th>Not-present trades</th><th>Not-present win rate</th><th>Not-present avg R</th><th>Difference (R)</th><th>Sample</th></tr></thead><tbody>
      {metrics.per_entity_breakdowns.concepts.map(row=><tr key={row.concept_id}><th>{row.name} ({row.role}){row.is_archived?" (Archived)":""}</th><td>{numberText(row.present.trades,0)}</td><td>{percentText(row.present.win_rate)}</td><td>{rText(row.present.average_r)}</td><td>{numberText(row.not_present.trades,0)}</td><td>{percentText(row.not_present.win_rate)}</td><td>{rText(row.not_present.average_r)}</td><td>{rText(row.average_r_difference)}</td><td>{row.flag??"—"}</td></tr>)}
     </tbody></table></div>{metrics.per_entity_breakdowns.concepts.length===0&&<p className="edge-empty">No configured concepts are available.</p>}
     <p className="reports-note">“Not present” includes false and unset Concept selections. Differences are descriptive associations, not causal effects.</p>
    </article></div>
   </section>}
   {activeTab==="Risk"&&<section className="reports-grid" aria-label="Risk reports">
    <article className="edge-card reports-card"><h3>Adherence bands</h3>
     <PerformanceTable title="Rule adherence" firstColumn="Rule adherence" rows={[
      {label:"100% adherence",summary:metrics.execution_behavior.adherence_bands["100_PERCENT"]},
      {label:"75–99% adherence",summary:metrics.execution_behavior.adherence_bands["75_TO_99"]},
      {label:"50–74% adherence",summary:metrics.execution_behavior.adherence_bands["50_TO_74"]},
      {label:"Below 50% adherence",summary:metrics.execution_behavior.adherence_bands["BELOW_50"]},
     ]}/>
    </article>
    <article className="edge-card reports-card"><h3>Drawdown</h3><div className="reports-drawdown-stats">
     <div><span>Current equity</span><strong>{numberText(metrics.current_equity)}</strong></div><div><span>Peak equity</span><strong>{numberText(metrics.peak_equity)}</strong></div>
     <div><span>Current drawdown</span><strong>{numberText(metrics.current_drawdown)}</strong><small>{percentText(metrics.current_drawdown_pct)}</small></div>
     <div><span>Maximum drawdown</span><strong>{numberText(metrics.max_drawdown)}</strong><small>{percentText(metrics.max_drawdown_pct)}</small></div>
     <div><span>Recovery factor</span><strong>{numberText(metrics.recovery_factor)}</strong></div>
    </div>
    <div className="reports-chart-group"><h4>Equity history · account currency</h4><EquitySeries values={metrics.equity_curve.map(point=>point.equity)} label="Currency equity history" valueLabel="Latest equity"/></div>
    <div className="reports-chart-group"><h4>Drawdown history · percentage</h4><EquitySeries values={metrics.equity_curve.map(point=>point.drawdown_pct)} label="Drawdown percentage history" valueLabel="Latest drawdown"/></div>
    </article>
    <div className="reports-full"><article className="edge-card reports-card"><h3>Risk and excursion metrics</h3>
     <p className="reports-note">Excursion magnitude does not establish whether an MAE or MFE event occurred before the stop or exit.</p>
     <StatList rows={[
      ["Average MAE — winners",rText(metrics.risk_reward.average_mae_winners)],["Average MAE — losers",rText(metrics.risk_reward.average_mae_losers)],
      ["Average MFE — winners",rText(metrics.risk_reward.average_mfe_winners)],["Average MFE — losers",rText(metrics.risk_reward.average_mfe_losers)],
      ["Winner capture",percentText(metrics.risk_reward.winner_capture_pct)],["Losers with MFE ≥1R",percentText(metrics.risk_reward.losers_mfe_at_least_1r_pct)],
      ["Winners with MAE ≥0.5R",percentText(metrics.risk_reward.winners_mae_at_least_half_r_pct)],
      ["Trades with both MAE and MFE",numberText(metrics.risk_reward.trades_with_both_excursions,0)],
      ["Trades eligible for excursion analysis",numberText(metrics.risk_reward.eligible_trade_count,0)],
     ]}/>
    </article></div>
   </section>}
   {activeTab==="Compare"&&<section className="edge-card reports-card" aria-label="Grouped comparison reports">
    <div className="reports-card-heading"><div><span>04 / COMPARE</span><h2>Compare performance by dimension</h2></div></div>
    <div className="reports-tabs reports-dimension-tabs" role="tablist" aria-label="Comparison dimension">
     {(["Playbook","Symbol","Session","Direction","Phase","Status","Weekday"] as CompareDimension[]).map(dimension=><button key={dimension} type="button" role="tab" aria-selected={compareDimension===dimension} className={compareDimension===dimension?"active":""} onClick={()=>setCompareDimension(dimension)}>{dimension}</button>)}
    </div>
    {["Playbook","Phase","Status"].includes(compareDimension)&&<p className="reports-note">This comparison follows the workbook's date-range-only population and intentionally ignores the selected Playbook, Phase, and Status filters. Other dimensions use the combined selected filters.</p>}
    <div className="dashboard-table-wrap"><table className="edge-table reports-compare-table">
     <thead><tr><th>{compareDimension}</th><th>Trades</th><th>Win rate</th><th>Net P/L</th><th>Average P/L</th><th>Avg R</th><th>Profit factor</th><th>Adherence</th><th>Sample</th>{compareDimension==="Playbook"&&<><th>t-stat</th><th>Verdict</th></>}</tr></thead>
     <tbody>{compareRows.map((row,index)=>{const item=row as Summary&{label:string;flag?:string|null;t_stat?:string|null;verdict?:string;archived?:boolean};
      return <tr key={item.label+"-"+index}><th>{item.label}{item.archived?" (Archived)":""}</th><td>{numberText(item.trades,0)}</td><td>{percentText(item.win_rate)}</td><td>{numberText(item.net_pl)}</td><td>{numberText(item.average_pl)}</td><td>{rText(item.average_r)}</td><td>{numberText(item.profit_factor)}</td><td>{percentText(item.average_adherence)}</td><td>{item.flag??"—"}</td>{compareDimension==="Playbook"&&<><td>{numberText(item.t_stat)}</td><td>{item.verdict??"—"}</td></>}</tr>;
     })}</tbody>
    </table></div>{compareRows.length===0&&<p className="edge-empty">No eligible comparison rows for this dimension.</p>}
   </section>}
  </>}
 </div>;
}
