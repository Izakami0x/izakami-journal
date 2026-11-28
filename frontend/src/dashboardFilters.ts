export type PhaseFilter = "" | "BACKTEST" | "FORWARD_TEST";
export type StatusFilter = "" | "TAKEN" | "MISSED";

export interface DashboardFilters {
  playbook_id: string;
  from_date: string;
  to_date: string;
  phase: PhaseFilter;
  status: StatusFilter;
}

export const EMPTY_DASHBOARD_FILTERS: DashboardFilters = {
  playbook_id: "",
  from_date: "",
  to_date: "",
  phase: "",
  status: "",
};
