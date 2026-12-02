import type { DashboardFilters, PhaseFilter, StatusFilter } from "./dashboardFilters";
import { EMPTY_DASHBOARD_FILTERS } from "./dashboardFilters";

export interface DashboardFilterPlaybook { id:string; name:string; is_archived:boolean; }

export default function FilterBar({filters,onFiltersChange,playbooks}:{
 filters:DashboardFilters;onFiltersChange:(next:DashboardFilters)=>void;playbooks:DashboardFilterPlaybook[];
}) {
 const today=new Date();
 const todayIso=today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");
 const quickRanges=[
  {label:"7D",from:(()=>{const date=new Date(today);date.setDate(date.getDate()-6);return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");})(),to:todayIso},
  {label:"30D",from:(()=>{const date=new Date(today);date.setDate(date.getDate()-29);return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");})(),to:todayIso},
  {label:"90D",from:(()=>{const date=new Date(today);date.setDate(date.getDate()-89);return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");})(),to:todayIso},
  {label:"YTD",from:today.getFullYear()+"-01-01",to:todayIso},{label:"All",from:"",to:""},
 ];
 const activeCount=[filters.playbook_id,filters.from_date,filters.to_date,filters.phase,filters.status].filter(Boolean).length;
 function update<K extends keyof DashboardFilters>(key:K,value:DashboardFilters[K]){onFiltersChange({...filters,[key]:value});}
 return <section className="edge-filter-bar" aria-label="Dashboard filters">
  <label><span>Playbook</span><select value={filters.playbook_id} onChange={event=>update("playbook_id",event.target.value)}><option value="">All playbooks</option>{playbooks.map(playbook=><option key={playbook.id} value={playbook.id}>{playbook.name}{playbook.is_archived?" (Archived)":""}</option>)}</select></label>
  <label><span>Phase</span><select value={filters.phase} onChange={event=>update("phase",event.target.value as PhaseFilter)}><option value="">All phases</option><option value="BACKTEST">Backtest</option><option value="FORWARD_TEST">Forward test</option></select></label>
  <label><span>Status</span><select value={filters.status} onChange={event=>update("status",event.target.value as StatusFilter)}><option value="">All setups</option><option value="TAKEN">Taken</option><option value="MISSED">Missed</option></select></label>
  <label><span>From</span><input type="date" value={filters.from_date} onChange={event=>update("from_date",event.target.value)}/></label>
  <label><span>To</span><input type="date" value={filters.to_date} onChange={event=>update("to_date",event.target.value)}/></label>
  <div className="edge-quick-ranges" role="group" aria-label="Quick date ranges">{quickRanges.map(range=><button key={range.label} type="button" className={filters.from_date===range.from&&filters.to_date===range.to?"is-active":""} aria-pressed={filters.from_date===range.from&&filters.to_date===range.to} onClick={()=>onFiltersChange({...filters,from_date:range.from,to_date:range.to})}>{range.label}</button>)}</div>
  <button type="button" className="edge-reset-button" onClick={()=>onFiltersChange(EMPTY_DASHBOARD_FILTERS)} disabled={!activeCount}>Reset{activeCount>0&&<span>{activeCount}</span>}</button>
 </section>;
}
