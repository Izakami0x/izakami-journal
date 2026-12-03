import { useEffect, useMemo, useState, type ReactNode, type KeyboardEvent } from "react";
import type { DashboardFilters } from "./dashboardFilters";
import FilterBar, { type DashboardFilterPlaybook } from "./FilterBar";
import { DEFAULT_MIN_TRADES_FOR_VERDICT } from "./reportThresholds";

type ReportsTab="Overview"|"Discipline"|"Timing"|"Risk"|"Compare";
type CompareDimension="Playbook"|"Symbol"|"Session"|"Direction"|"Phase"|"Status"|"Weekday";
interface Summary { trades:number;win_rate:string|null;net_pl:string|null;average_pl:string|null;average_r:string|null;profit_factor:string|null;average_adherence:string|null;flag?:string|null; }
interface Kpis {
 average_rule_adherence:string|null;plan_followed_rate:string|null;plan_followed_count:number;day_win_rate:string|null;
 max_win_streak:number;max_loss_streak:number;days_traded:number;weeks_traded:number;average_trades_per_day:string|null;
 most_trades_in_one_day:number;most_trades_in_one_week:number;days_over_daily_limit:number;weeks_over_weekly_limit:number;
 best_day_net_pl:string|null;worst_day_net_pl:string|null;winning_days:number;losing_days:number;
 trades_with_mistake_tag:number;mistake_tag_share:string;full_screenshot_evidence_trades:number;
 full_screenshot_evidence_share:string|null;trades_with_veto:number;backtest_trades:number;forward_test_trades:number;current_streak:number;
}
interface RiskReward {
 average_winner_r:string|null;average_loser_r:string|null;realized_reward_risk:string|null;
 average_mae_winners:string|null;average_mae_losers:string|null;average_mfe_winners:string|null;average_mfe_losers:string|null;
 winner_capture_pct:string|null;losers_mfe_at_least_1r_pct:string|null;winners_mae_at_least_half_r_pct:string|null;
 trades_with_both_excursions:number;eligible_trade_count:number;
}
interface EntityRow extends Summary {symbol?:string;direction?:string;session?:string;weekday?:string;hour?:number;}
interface ConceptRow {
 concept_id:string;name:string;role:string;is_archived:boolean;
 present:{trades:number;win_rate:string|null;average_r:string|null};
 not_present:{trades:number;win_rate:string|null;average_r:string|null};
 average_r_difference:string|null;flag:string|null;
}
interface ComparisonRow extends Summary {playbook_id?:string;name?:string;is_archived?:boolean;t_stat?:string|null;verdict?:string;phase?:string;status?:string;}
interface ReportMetrics {
 net_r:string;trade_count:number;profit_factor:string|null;wins:number;losses:number;breakeven:number;win_rate:string|null;loss_rate:string|null;
 gross_profit:string|null;gross_loss:string|null;net_pl:string|null;average_net_pl:string|null;average_win_pl:string|null;average_loss_pl:string|null;
 payoff_ratio:string|null;expectancy_pl:string|null;largest_win:string|null;largest_loss:string|null;average_r:string|null;standard_deviation_r:string|null;
 t_stat:string|null;return_on_starting_balance:string|null;current_equity:string|null;peak_equity:string|null;current_drawdown:string|null;
 current_drawdown_pct:string|null;max_drawdown:string|null;max_drawdown_pct:string|null;recovery_factor:string|null;
 equity_curve:{trade_index:number;equity:string;drawdown_pct:string}[];
 risk_reward:RiskReward;
 execution_behavior:{kpis:Kpis;plan_followed_comparison:{followed:Summary;not_followed:Summary};adherence_bands:Record<string,Summary>;mistake_tag_performance:Record<string,Summary>};
 date_range_comparisons:{playbooks:(ComparisonRow&{playbook_id:string;name:string;is_archived:boolean;t_stat:string|null;verdict:string})[];phases:(ComparisonRow&{phase:string})[];statuses:(ComparisonRow&{status:string})[]};
 per_entity_breakdowns:{instruments:(EntityRow&{symbol:string})[];directions:(EntityRow&{direction:string})[];concepts:ConceptRow[];sessions:(EntityRow&{session:string})[];weekdays:(EntityRow&{weekday:string})[];entry_hours:(EntityRow&{hour:number})[]};
}
interface ReportsResponse {eligible_trade_count:number;metrics:ReportMetrics;}
type StatRow={label:string;summary:Summary;archived?:boolean};
type StatsColumn<T>={key:string;label:string;render:(row:T)=>ReactNode;sortable?:boolean;};
type SortState={key:string;direction:"asc"|"desc"};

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
function negativeNumberText(value:string|null|undefined):string{return value===null||value===undefined?"—":numberText(-Math.abs(Number(value)));}
function negativePercentText(value:string|null|undefined):string{return value===null||value===undefined?"—":percentText(String(-Math.abs(Number(value))));}

function StatsTable<T extends {label:string}>({title,rows,columns,rowKey,tableClass="reports-table",sort,onSort,emptyMessage="No eligible records in this group."}:{
 title?:string;rows:T[];columns:StatsColumn<T>[];rowKey:(row:T,index:number)=>string;tableClass?:string;
 sort?:SortState;onSort?:(key:string)=>void;emptyMessage?:string;
}){
 return <div className="reports-stats-table">{title&&<h3>{title}</h3>}
  {rows.length===0?<p className="edge-empty">{emptyMessage}</p>:<div className="dashboard-table-wrap"><table className={"edge-table "+tableClass}>
   <thead><tr>{columns.slice(0,7).map(column=><th key={column.key} scope="col" aria-sort={sort?.key===column.key?(sort.direction==="asc"?"ascending":"descending"):undefined}>
    {onSort&&column.sortable?<button type="button" className="reports-sort-button" onClick={()=>onSort(column.key)}>{column.label}{sort?.key===column.key?(sort.direction==="asc"?" ▲":" ▼"):""}</button>:column.label}
   </th>)}</tr></thead>
   <tbody>{rows.map((row,index)=><tr key={rowKey(row,index)}>{columns.slice(0,7).map((column,columnIndex)=>columnIndex===0
    ?<th key={column.key} scope="row">{column.render(row)}</th>
    :<td key={column.key} data-label={typeof column.label==="string"?column.label:column.key}>{column.render(row)}</td>)}</tr>)}</tbody>
  </table></div>}
 </div>;
}
function lowSample(flag:string|null|undefined){return flag?<span className="reports-low-sample" title={flag}>Low sample</span>:"—";}
function summaryRows<T extends Summary>(rows:T[],label:(row:T,index:number)=>string,eligible:boolean):StatRow[]{
 return rows.map((summary,index)=>({label:label(summary,index),summary:{...summary,flag:eligible?summary.flag:null}}));
}
function summaryColumns(firstColumn:string,eligible:boolean):StatsColumn<StatRow>[]{
 const columns:StatsColumn<StatRow>[]=[
  {key:"label",label:firstColumn,render:row=><>{row.label}{row.archived?" (Archived)":""}</>},
  {key:"trades",label:"Trades",sortable:true,render:row=>numberText(row.summary.trades,0)},
  {key:"win_rate",label:"Win rate",render:row=>percentText(row.summary.win_rate)},
  {key:"net_pl",label:"Net / avg P/L",render:row=><>{numberText(row.summary.net_pl)}<small className="reports-cell-sub">{numberText(row.summary.average_pl)}</small></>},
  {key:"average_r",label:"Avg R",render:row=>rText(row.summary.average_r)},
  {key:"profit_adherence",label:"Profit factor / adherence",render:row=><>{numberText(row.summary.profit_factor)}<small className="reports-cell-sub">{percentText(row.summary.average_adherence)}</small></>},
 ];
 if(eligible)columns.push({key:"sample",label:"Sample",render:row=>lowSample(row.summary.flag)});
 return columns;
}
function EquitySeries({values,label,valueLabel,formatter}:{values:{trade_index:number;value:string}[];label:string;valueLabel:string;formatter:(value:string)=>string}){
 const valid=values.map(point=>({...point,n:Number(point.value)})).filter(point=>Number.isFinite(point.n));
 if(valid.length<2)return <p className="edge-empty">At least two eligible trades are needed to show this history.</p>;
 const numbers=valid.map(point=>point.n),min=Math.min(...numbers),max=Math.max(...numbers),span=max-min||1;
 const points=numbers.map((value,index)=>(8+index*584/Math.max(1,numbers.length-1))+","+(52-((value-min)/span)*42)).join(" ");
 return <div className="reports-series"><div className="reports-y-axis-labels"><span>{formatter(String(max))}</span><span>{formatter(String(min))}</span></div><svg viewBox="0 0 600 60" role="img" aria-label={label}>
  <line x1="8" y1="52" x2="592" y2="52" className="reports-series-axis"/><polyline points={points} className="reports-series-line"/>
 </svg><div className="reports-axis-label"><span>Trade # {valid[0].trade_index}</span><span>Trade # {valid[valid.length-1].trade_index}</span></div>
 <div><span>{valueLabel}</span><b>{formatter(valid[valid.length-1].value)}</b></div></div>;
}
function StatList({rows}:{rows:{group:string;label:string;value:string}[]}){
 const groups=["Performance","Risk & return","Discipline","Trading activity"];
 return <div className="reports-overview-groups">{groups.map(group=><details className="reports-overview-group" key={group} open>
  <summary>{group}</summary><div className="reports-stat-list">{rows.filter(row=>row.group===group).map(row=><div className="reports-stat" key={row.label}>
   <span>{row.label}</span>{row.label==="t-stat of average R"&&<details className="reports-help-popover"><summary aria-label="About t-stat">?</summary><span>Rule-of-thumb only; not proof of a genuine edge.</span></details>}<strong>{row.value}</strong>
  </div>)}</div>
 </details>)}</div>;
}
function TabList({active,onChange}:{active:ReportsTab;onChange:(tab:ReportsTab)=>void}){
 const tabs:ReportsTab[]=["Overview","Discipline","Timing","Risk","Compare"];
 function onKeyDown(event:KeyboardEvent<HTMLDivElement>){
  if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
  event.preventDefault();const index=tabs.indexOf(active),next=(index+(event.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;onChange(tabs[next]);
  requestAnimationFrame(()=>document.getElementById("reports-tab-"+tabs[next])?.focus());
 }
 return <div className="reports-tabs" role="tablist" aria-label="Report sections" onKeyDown={onKeyDown}>
  {tabs.map(tab=><button id={"reports-tab-"+tab} key={tab} type="button" role="tab" aria-controls="reports-tabpanel" aria-selected={active===tab} tabIndex={active===tab?0:-1} className={active===tab?"active":""} onClick={()=>onChange(tab)}>{tab}</button>)}
 </div>;
}

export default function ReportsPage({filters,onFiltersChange}:{filters:DashboardFilters;onFiltersChange?:(next:DashboardFilters)=>void}){
 const [data,setData]=useState<ReportsResponse|null>(null);
 const [requestState,setRequestState]=useState<{key:string;error:string|null}|null>(null);
 const [retry,setRetry]=useState(0);
 const [activeTab,setActiveTab]=useState<ReportsTab>(()=>typeof window!=="undefined"&&["Overview","Discipline","Timing","Risk","Compare"].includes(new URLSearchParams(window.location.search).get("tab")??"")?new URLSearchParams(window.location.search).get("tab") as ReportsTab:"Overview");
 const [compareDimension,setCompareDimension]=useState<CompareDimension>("Playbook");
 const changeCompareDimension=(dimension:CompareDimension)=>setCompareDimension(dimension);
 const [compareSort,setCompareSort]=useState<SortState>({key:"trades",direction:"desc"});
 const [compareColumns,setCompareColumns]=useState<string[]>(["label","trades","win_rate","net_pl","average_r","profit_factor","sample"]);
 const [showZeroMistakes,setShowZeroMistakes]=useState(false);
 const [playbooks,setPlaybooks]=useState<DashboardFilterPlaybook[]>([]);
 const [playbookError,setPlaybookError]=useState("");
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
  if(reversedDates)return;
  const controller=new AbortController();
  fetch("/api/dashboard/aggregates"+(queryString?"?"+queryString:""),{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error(await readError(response));return response.json() as Promise<ReportsResponse>;
  }).then(result=>{if(!controller.signal.aborted){setData(result);setRequestState({key:requestKey,error:null});}})
   .catch((reason:unknown)=>{if(!controller.signal.aborted&&reason instanceof Error&&reason.name!=="AbortError")setRequestState({key:requestKey,error:reason.message});});
  return()=>controller.abort();
 },[queryString,requestKey,reversedDates]);
 useEffect(()=>{
  if(!onFiltersChange)return;
  const controller=new AbortController();
  fetch("/api/playbooks",{signal:controller.signal}).then(async response=>{if(!response.ok)throw new Error(await readError(response));return response.json() as Promise<DashboardFilterPlaybook[]>;})
   .then(items=>{if(!controller.signal.aborted)setPlaybooks(items);})
   .catch((reason:unknown)=>{if(!controller.signal.aborted&&reason instanceof Error&&reason.name!=="AbortError")setPlaybookError(reason.message);});
  return()=>controller.abort();
 },[onFiltersChange]);
 useEffect(()=>{
  const url=new URL(window.location.href);url.searchParams.set("tab",activeTab);window.history.replaceState(window.history.state,"",url.toString());
 },[activeTab]);
 const metrics=data?.metrics,kpis=metrics?.execution_behavior?.kpis;
 const isLoading=!reversedDates&&requestState?.key!==requestKey;
 const error=requestState?.key===requestKey?requestState.error??"":"";
 const canRender=Boolean(kpis&&metrics?.per_entity_breakdowns&&metrics?.date_range_comparisons&&metrics?.risk_reward);
 const eligible=data?.eligible_trade_count??0,hasSample=eligible>=DEFAULT_MIN_TRADES_FOR_VERDICT;
 const compareRows=useMemo<ComparisonRow[]>(()=>{
  if(!metrics)return [];
  const dateComparisons=metrics.date_range_comparisons,entityBreakdowns=metrics.per_entity_breakdowns;
  switch(compareDimension){
   case "Playbook":return dateComparisons?.playbooks??[];
   case "Symbol":return entityBreakdowns?.instruments??[];
   case "Session":return entityBreakdowns?.sessions??[];
   case "Direction":return entityBreakdowns?.directions??[];
   case "Phase":return dateComparisons?.phases??[];
   case "Status":return dateComparisons?.statuses??[];
   case "Weekday":return entityBreakdowns?.weekdays??[];
  }
 },[metrics,compareDimension]);
 const overviewRows:{group:string;label:string;value:string}[]=metrics&&kpis?[
  {group:"Performance",label:"Net P/L",value:numberText(metrics.net_pl)},
  {group:"Performance",label:"Total Net R",value:signedRText(metrics.net_r)},
  {group:"Performance",label:"Counted trades",value:numberText(metrics.trade_count,0)},
  {group:"Performance",label:"Winners / losers / breakeven",value:metrics.wins+" / "+metrics.losses+" / "+metrics.breakeven},
  {group:"Performance",label:"Trade win rate",value:percentText(metrics.win_rate)},
  {group:"Performance",label:"Loss rate",value:percentText(metrics.loss_rate)},
  {group:"Performance",label:"Gross profit",value:numberText(metrics.gross_profit)},
  {group:"Performance",label:"Gross loss (magnitude)",value:numberText(metrics.gross_loss)},
  {group:"Performance",label:"Average net P/L",value:numberText(metrics.average_net_pl)},
  {group:"Performance",label:"Average win / loss P/L",value:numberText(metrics.average_win_pl)+" / "+numberText(metrics.average_loss_pl)},
  {group:"Performance",label:"Largest win / loss",value:numberText(metrics.largest_win)+" / "+numberText(metrics.largest_loss)},
  {group:"Performance",label:"Profit factor",value:numberText(metrics.profit_factor)},
  {group:"Performance",label:"Payoff ratio",value:numberText(metrics.payoff_ratio)},
  {group:"Performance",label:"Expectancy (R)",value:rText(metrics.average_r)},
  {group:"Performance",label:"Expectancy (P/L)",value:numberText(metrics.expectancy_pl)},
  {group:"Performance",label:"R standard deviation",value:numberText(metrics.standard_deviation_r)},
  {group:"Performance",label:"t-stat of average R",value:numberText(metrics.t_stat)},
  {group:"Performance",label:"Return on starting balance",value:percentText(metrics.return_on_starting_balance)},
  {group:"Risk & return",label:"Average winning R",value:rText(metrics.risk_reward.average_winner_r)},
  {group:"Risk & return",label:"Average losing R",value:rText(metrics.risk_reward.average_loser_r)},
  {group:"Risk & return",label:"Realized reward / risk",value:numberText(metrics.risk_reward.realized_reward_risk)},
  {group:"Discipline",label:"Average rule adherence",value:percentText(kpis.average_rule_adherence)},
  {group:"Discipline",label:"Plan-followed rate / count",value:percentText(kpis.plan_followed_rate)+" / "+numberText(kpis.plan_followed_count,0)},
  {group:"Discipline",label:"Day win rate",value:percentText(kpis.day_win_rate)},
  {group:"Discipline",label:"Mistake-tagged trades / share",value:kpis.trades_with_mistake_tag+" / "+percentText(kpis.mistake_tag_share)},
  {group:"Discipline",label:"Full-evidence trades / share",value:kpis.full_screenshot_evidence_trades+" / "+percentText(kpis.full_screenshot_evidence_share)},
  {group:"Discipline",label:"Trades with veto",value:numberText(kpis.trades_with_veto,0)},
  {group:"Trading activity",label:"Winning / losing days",value:kpis.winning_days+" / "+kpis.losing_days},
  {group:"Trading activity",label:"Days / weeks traded",value:kpis.days_traded+" / "+kpis.weeks_traded},
  {group:"Trading activity",label:"Best / worst day net P/L",value:numberText(kpis.best_day_net_pl)+" / "+numberText(kpis.worst_day_net_pl)},
  {group:"Trading activity",label:"Maximum win / loss streak",value:kpis.max_win_streak+" / "+kpis.max_loss_streak},
  {group:"Trading activity",label:"Current streak",value:numberText(kpis.current_streak,0)},
  {group:"Trading activity",label:"Average trades per day",value:numberText(kpis.average_trades_per_day)},
  {group:"Trading activity",label:"Most trades in one day / week",value:kpis.most_trades_in_one_day+" / "+kpis.most_trades_in_one_week},
  {group:"Trading activity",label:"Days / weeks over limits",value:kpis.days_over_daily_limit+" / "+kpis.weeks_over_weekly_limit},
  {group:"Trading activity",label:"Backtest / forward-test trades",value:kpis.backtest_trades+" / "+kpis.forward_test_trades},
 ]:[];
 const planRows:StatRow[]=metrics?.execution_behavior?.plan_followed_comparison?[
  {label:"Plan followed",summary:metrics.execution_behavior.plan_followed_comparison.followed},
  {label:"Plan not followed",summary:metrics.execution_behavior.plan_followed_comparison.not_followed},
 ]:[];
 const mistakeRows:StatRow[]=metrics?.execution_behavior?.mistake_tag_performance?Object.entries(metrics.execution_behavior.mistake_tag_performance).map(([label,summary])=>({label:label==="None"?"No mistake tag":label,summary})).sort((a,b)=>a.label==="No mistake tag"?(b.label==="No mistake tag"?0:-1):b.label==="No mistake tag"?1:a.label.localeCompare(b.label)):[];
 const visibleMistakes=mistakeRows.filter(row=>showZeroMistakes||row.summary.trades>0);
 const adherenceRows:StatRow[]=metrics?.execution_behavior?.adherence_bands?[
  {label:"100% adherence",summary:metrics.execution_behavior.adherence_bands["100_PERCENT"]},
  {label:"75–99% adherence",summary:metrics.execution_behavior.adherence_bands["75_TO_99"]},
  {label:"50–74% adherence",summary:metrics.execution_behavior.adherence_bands["50_TO_74"]},
  {label:"Below 50% adherence",summary:metrics.execution_behavior.adherence_bands["BELOW_50"]},
 ]:[];
 const conceptsByRole=useMemo(()=>{
  const groups=new Map<string,ConceptRow[]>();
  for(const concept of metrics?.per_entity_breakdowns?.concepts??[]){const rows=groups.get(concept.role)??[];rows.push(concept);groups.set(concept.role,rows);}
  return [...groups.entries()];
 },[metrics]);
 const compareDisplayRows=useMemo(()=>{
  const counts=new Map<string,number>();
  return compareRows.filter(row=>row.trades>0).map(row=>{
   const label=compareDimension==="Playbook"?row.name??"—":compareDimension==="Symbol"?(row as EntityRow).symbol??"—":compareDimension==="Session"?(row as EntityRow).session??"—":compareDimension==="Direction"?(row as EntityRow).direction??"—":compareDimension==="Phase"?(row.phase==="BACKTEST"?"Backtest":"Forward test"):compareDimension==="Status"?(row.status==="TAKEN"?"Taken":"Missed"):(row as EntityRow).weekday??"—";
   const count=(counts.get(label)??0)+1;counts.set(label,count);
   return {...row,label:count===1?label:label+" ("+count+")",archived:row.is_archived??false};
  });
 },[compareRows,compareDimension]);
 const sortedCompareRows=useMemo(()=>[...compareDisplayRows].sort((a,b)=>{
  const key=compareSort.key,left=(a as unknown as Record<string,unknown>)[key],right=(b as unknown as Record<string,unknown>)[key];
  const ln=typeof left==="number"?left:typeof left==="string"&&left.trim()!==""?Number(left):NaN;
  const rn=typeof right==="number"?right:typeof right==="string"&&right.trim()!==""?Number(right):NaN;
  const order=Number.isFinite(ln)&&Number.isFinite(rn)?ln-rn:String(left??"").localeCompare(String(right??""));
  return compareSort.direction==="asc"?order:-order;
 }),[compareDisplayRows,compareSort]);
 const compareColumnOptions:StatsColumn<(typeof compareDisplayRows)[number]>[]=[
  {key:"label",label:compareDimension,render:row=><>{row.label}{row.archived?" (Archived)":""}</>,sortable:true},
  {key:"trades",label:"Trades",render:row=>numberText(row.trades,0),sortable:true},
  {key:"win_rate",label:"Win rate",render:row=>percentText(row.win_rate),sortable:true},
  {key:"net_pl",label:"Net / avg P/L",render:row=><>{numberText(row.net_pl)}<small className="reports-cell-sub">{numberText(row.average_pl)}</small></>,sortable:true},
  {key:"average_r",label:"Avg R",render:row=>rText(row.average_r),sortable:true},
  {key:"profit_factor",label:"Profit factor",render:row=>numberText(row.profit_factor),sortable:true},
  {key:"average_adherence",label:"Adherence",render:row=>percentText(row.average_adherence),sortable:true},
  {key:"sample",label:"Sample",render:row=>lowSample(row.flag),sortable:false},
  ...(compareDimension==="Playbook"?[{key:"t_stat",label:"t-stat",render:(row:(typeof compareDisplayRows)[number])=>numberText(row.t_stat??null),sortable:true},{key:"verdict",label:"Verdict",render:(row:(typeof compareDisplayRows)[number])=>row.verdict??"—",sortable:true}]:[]),
 ];
 const activeFilterChips=[
  ...(filters.playbook_id?["Playbook: "+(playbooks.find(item=>item.id===filters.playbook_id)?.name??filters.playbook_id)]:[]),
  ...(filters.from_date?["From: "+filters.from_date]:[]),...(filters.to_date?["To: "+filters.to_date]:[]),
  ...(filters.phase?["Phase: "+(filters.phase==="BACKTEST"?"Backtest":"Forward test")]:[]),
  ...(filters.status?["Status: "+(filters.status==="TAKEN"?"Taken":"Missed")]:[]),
 ];
 function changeTab(tab:ReportsTab){setActiveTab(tab);}
 function toggleCompareColumn(key:string,checked:boolean){
  setCompareColumns(current=>checked?(current.length>=7?current:[...current,key]):current.filter(item=>item!==key));
 }
 function sortCompare(key:string){
  setCompareSort(current=>({key,direction:current.key===key&&current.direction==="asc"?"desc":"asc"}));
 }
 const summaryTableCols=summaryColumns("Group",hasSample);
 return <div className="edge-dashboard edge-reports">
  {onFiltersChange?<FilterBar filters={filters} onFiltersChange={onFiltersChange} playbooks={playbooks}/>:<div className="reports-readonly-filters">
   {activeFilterChips.map(chip=><span key={chip}>{chip}</span>)}<a href="/">Change on Dashboard</a>
  </div>}
  {playbookError&&onFiltersChange&&<p className="dashboard-note" role="status">Playbook options could not be loaded: {playbookError}</p>}
  <div className="reports-context"><span>Currently {eligible} eligible trades.</span></div>
  <TabList active={activeTab} onChange={changeTab}/>
  {data&&eligible<DEFAULT_MIN_TRADES_FOR_VERDICT&&<p className="reports-early-data" role="status">Early data: {eligible} of {DEFAULT_MIN_TRADES_FOR_VERDICT} trades</p>}
  {reversedDates&&<p className="dashboard-error" role="alert">From date must not be later than To date.</p>}
  {isLoading&&<div className="dashboard-state" role="status">Loading report data…</div>}
  {!isLoading&&error&&<div className="dashboard-state dashboard-state-error" role="alert"><strong>Report data unavailable</strong><p>{error}</p><button className="dashboard-reset" type="button" onClick={()=>setRetry(value=>value+1)}>Retry</button></div>}
  {!isLoading&&!error&&!reversedDates&&data&&!canRender&&<div className="dashboard-state" role="status">Report data is unavailable for this response.</div>}
  {!isLoading&&!error&&!reversedDates&&data&&canRender&&metrics&&kpis&&<section id="reports-tabpanel" role="tabpanel" aria-labelledby={"reports-tab-"+activeTab}>
   {activeTab==="Overview"&&<section className="edge-card reports-card" aria-label="Detailed workbook statistics">
    <div className="reports-card-heading"><div><span>01 / Overview</span><h2>Your stats</h2></div><small>{eligible} eligible trades</small></div>
    <StatList rows={overviewRows}/>
   </section>}
   {activeTab==="Discipline"&&<section className="reports-grid" aria-label="Discipline reports">
    <article className="edge-card reports-card"><h3>Plan-followed performance</h3><StatsTable rows={planRows} columns={summaryTableCols} rowKey={row=>row.label}/></article>
    <article className="edge-card reports-card"><div className="reports-card-heading"><h3>Mistake-tag performance</h3><label className="reports-toggle"><input type="checkbox" checked={showZeroMistakes} onChange={event=>setShowZeroMistakes(event.target.checked)}/>Show zero-trade tags</label></div><StatsTable rows={visibleMistakes} columns={summaryColumns("Mistake tag",hasSample)} rowKey={row=>row.label} emptyMessage="No mistake-tag data for this sample."/></article>
    <article className="edge-card reports-card"><h3>Rule adherence bands</h3><StatsTable rows={adherenceRows} columns={summaryColumns("Rule adherence",hasSample)} rowKey={row=>row.label}/></article>
    <div className="reports-full"><article className="edge-card reports-card"><h3>Concept contribution · observational, not causal</h3>
     {conceptsByRole.map(([role,rows])=><section className="reports-concept-role" key={role}><h4>{role}</h4><StatsTable rows={rows.map(row=>({label:row.name+(row.is_archived?" (Archived)":""),row}))} rowKey={item=>item.row.concept_id} columns={[
      {key:"label",label:"Concept",render:item=>item.label},
      {key:"trades",label:"Present / not-present trades",render:item=>numberText(item.row.present.trades,0)+" / "+numberText(item.row.not_present.trades,0)},
      {key:"win_rate",label:"Present / not-present win rate",render:item=>percentText(item.row.present.win_rate)+" / "+percentText(item.row.not_present.win_rate)},
      {key:"average_r",label:"Present / not-present avg R",render:item=>rText(item.row.present.average_r)+" / "+rText(item.row.not_present.average_r)},
      {key:"difference",label:"Difference (R)",render:item=>rText(item.row.average_r_difference)},
      ...(hasSample?[{key:"sample",label:"Sample",render:(item:{label:string;row:ConceptRow})=>lowSample(item.row.flag)}]:[]),
     ]}/></section>)}
     {conceptsByRole.length===0&&<p className="edge-empty">No configured concepts are available.</p>}
     <p className="reports-note">“Not present” includes false and unset Concept selections. Differences are descriptive associations, not causal effects.</p>
    </article></div>
   </section>}
   {activeTab==="Timing"&&<section className="reports-grid" aria-label="Timing reports">
    <article className="edge-card reports-card"><h3>By session</h3><StatsTable rows={summaryRows(metrics.per_entity_breakdowns.sessions,row=>row.session,hasSample)} columns={summaryColumns("Session",hasSample)} rowKey={row=>row.label}/></article>
    <article className="edge-card reports-card"><h3>By weekday</h3><StatsTable rows={summaryRows(metrics.per_entity_breakdowns.weekdays,row=>row.weekday,hasSample)} columns={summaryColumns("Weekday",hasSample)} rowKey={row=>row.label}/></article>
    <div className="reports-full"><article className="edge-card reports-card"><h3>Entry hours</h3>
     <div className="reports-hour-strip" role="img" aria-label={"Trade counts by entry hour: "+Array.from({length:24},(_,hour)=>{const row=metrics.per_entity_breakdowns.entry_hours.find(item=>item.hour===hour);return String(hour).padStart(2,"0")+":00 "+(row?.trades??0);}).join(", ")}>
      {Array.from({length:24},(_,hour)=>{const row=metrics.per_entity_breakdowns.entry_hours.find(item=>item.hour===hour);const count=row?.trades??0;const max=Math.max(1,...metrics.per_entity_breakdowns.entry_hours.map(item=>item.trades));return <div key={hour} title={String(hour).padStart(2,"0")+":00 · "+count+" trades"}><i style={{height:Math.max(3,count/max*42)+"px"}}/><span>{String(hour).padStart(2,"0")}</span></div>;})}
     </div>
     <StatsTable rows={summaryRows(metrics.per_entity_breakdowns.entry_hours.filter(row=>row.trades>0),row=>String(row.hour).padStart(2,"0")+":00",hasSample)} columns={summaryColumns("Entry hour",hasSample)} rowKey={row=>row.label} emptyMessage="No entry hours have eligible trades."/>
    </article></div>
   </section>}
   {activeTab==="Risk"&&<section className="reports-grid" aria-label="Risk reports">
    <article className="edge-card reports-card"><h3>Drawdown</h3><div className="reports-drawdown-stats">
     <div><span>Current equity</span><strong>{numberText(metrics.current_equity)}</strong></div><div><span>Peak equity</span><strong>{numberText(metrics.peak_equity)}</strong></div>
     <div><span>Current drawdown</span><strong>{negativeNumberText(metrics.current_drawdown)}</strong><small>{negativePercentText(metrics.current_drawdown_pct)}</small></div>
     <div><span>Maximum drawdown</span><strong>{negativeNumberText(metrics.max_drawdown)}</strong><small>{negativePercentText(metrics.max_drawdown_pct)}</small></div>
     <div><span>Recovery factor</span><strong>{numberText(metrics.recovery_factor)}</strong></div>
    </div>
    <div className="reports-chart-group"><h4>Equity history</h4><EquitySeries values={metrics.equity_curve.map(point=>({trade_index:point.trade_index,value:point.equity}))} label="Equity history by trade number" valueLabel="Latest equity" formatter={numberText}/></div>
    <div className="reports-chart-group"><h4>Drawdown history</h4><EquitySeries values={metrics.equity_curve.map(point=>({trade_index:point.trade_index,value:point.drawdown_pct}))} label="Drawdown percentage history by trade number" valueLabel="Latest drawdown" formatter={percentText}/></div>
    </article>
    <article className="edge-card reports-card"><h3>Risk and excursion metrics</h3>
     <p className="reports-note">Excursion magnitude does not establish whether an MAE or MFE event occurred before the stop or exit.</p>
     <div className="reports-stat-list">
      {[
       ["Average winner R",rText(metrics.risk_reward.average_winner_r)],["Average loser R",rText(metrics.risk_reward.average_loser_r)],
       ["Realized reward / risk",numberText(metrics.risk_reward.realized_reward_risk)],["Average MAE — winners",rText(metrics.risk_reward.average_mae_winners)],
       ["Average MAE — losers",rText(metrics.risk_reward.average_mae_losers)],["Average MFE — winners",rText(metrics.risk_reward.average_mfe_winners)],
       ["Average MFE — losers",rText(metrics.risk_reward.average_mfe_losers)],["Winner capture",percentText(metrics.risk_reward.winner_capture_pct)],
       ["Losers with MFE ≥1R",percentText(metrics.risk_reward.losers_mfe_at_least_1r_pct)],["Winners with MAE ≥0.5R",percentText(metrics.risk_reward.winners_mae_at_least_half_r_pct)],
       ["Trades with both MAE and MFE",numberText(metrics.risk_reward.trades_with_both_excursions,0)],["Trades eligible for excursion analysis",numberText(metrics.risk_reward.eligible_trade_count,0)],
      ].map(([label,value])=><div className="reports-stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}
     </div>
    </article>
   </section>}
   {activeTab==="Compare"&&<section className="edge-card reports-card" aria-label="Grouped comparison reports">
    <div className="reports-card-heading"><div><span>05 / Compare</span><h2>Compare performance by dimension</h2></div></div>
    <div className="reports-tabs reports-dimension-tabs" role="tablist" aria-label="Comparison dimension" onKeyDown={event=>{if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;event.preventDefault();const dimensions:CompareDimension[]=["Playbook","Symbol","Session","Direction","Phase","Status","Weekday"];const index=dimensions.indexOf(compareDimension);const next=dimensions[(index+(event.key==="ArrowRight"?1:-1)+dimensions.length)%dimensions.length];changeCompareDimension(next);requestAnimationFrame(()=>document.getElementById("reports-dimension-"+next)?.focus());}}>
     {(["Playbook","Symbol","Session","Direction","Phase","Status","Weekday"] as CompareDimension[]).map(dimension=><button id={"reports-dimension-"+dimension} key={dimension} type="button" role="tab" aria-controls="reports-compare-panel" aria-selected={compareDimension===dimension} tabIndex={compareDimension===dimension?0:-1} onClick={()=>changeCompareDimension(dimension)}>{dimension}</button>)}
    </div>
    <div id="reports-compare-panel" role="tabpanel" aria-label={compareDimension+" comparison"}>
    {["Playbook","Phase","Status"].includes(compareDimension)&&<p className="reports-note">This comparison follows the workbook's date-range-only population and intentionally ignores the selected Playbook, Phase, and Status filters. Other dimensions use the combined selected filters.</p>}
    <div className="reports-compare-controls"><details className="reports-columns-menu"><summary>Columns</summary><div>{compareColumnOptions.filter(column=>hasSample||column.key!=="sample").map(column=><label key={column.key}><input type="checkbox" checked={compareColumns.includes(column.key)} disabled={!compareColumns.includes(column.key)&&compareColumns.length>=7} onChange={event=>toggleCompareColumn(column.key,event.target.checked)}/>{column.label}</label>)}</div></details></div>
    <StatsTable rows={sortedCompareRows} columns={compareColumnOptions.filter(column=>compareColumns.includes(column.key)&& (hasSample||column.key!=="sample"))} rowKey={(row,index)=>row.label+"-"+index} tableClass="reports-compare-table" sort={compareSort} onSort={sortCompare} emptyMessage="No eligible comparison rows for this dimension."/>
    </div>
   </section>}
  </section>}
 </div>;
}
