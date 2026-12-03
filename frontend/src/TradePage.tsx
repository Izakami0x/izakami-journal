import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from "react";
import { EMPTY_DASHBOARD_FILTERS, type DashboardFilters } from "./dashboardFilters";

type CatalogReference = {
  id: string; name: string; role?: string; is_archived: boolean;
  input_type?: "CHECKBOX" | "NUMBER" | "TEXT" | "DROPDOWN";
  required_to_save?: boolean;
  options?: string[];
  value?: string | null;
};
type TradeDiagnostic = {
  code: string;
  field: string | null;
  message: string;
  severity: "exclusion" | "warning" | "analysis_omission";
  scope: string;
};
type TradeDiagnostics = {
  exclusions: TradeDiagnostic[];
  warnings: TradeDiagnostic[];
  analysis_omissions: TradeDiagnostic[];
  has_exclusions: boolean;
};
type Trade = {
  id: string; sequence: number; trade_date: string | null; entry_time: string | null;
  symbol: string | null; direction: "LONG" | "SHORT" | null; playbook_id: string | null;
  playbook: CatalogReference | null; phase: "BACKTEST" | "FORWARD_TEST" | null;
  status: "TAKEN" | "MISSED"; entry_price: string | null; initial_stop: string | null;
  exit_price: string | null; size: string | null; fees: string; mae_price: string | null;
  mfe_price: string | null; mistake_tag: string | null; notes: string | null;
  concept_ids: string[]; concept_values?: Record<string, string>;
  concepts: CatalogReference[]; evidence_links: Record<string, string>;
  draft: { is_incomplete: boolean; missing_required_fields: string[] };
  diagnostics: TradeDiagnostics;
  calculation: { net_pl: string | null; r_multiple: string | null; outcome: string | null } | null;
  adherence: { rules_required: number; rules_met: number; rule_adherence: string | null; veto_count: number; extra_concept_count: number; plan_followed: boolean | null } | null;
};
type Options = { concepts: CatalogReference[]; playbooks: CatalogReference[] };
type PlaybookDetail = {
  id: string; name: string; thesis: string | null; written_rules: string | null;
  selected_concept_ids: string[]; is_archived: boolean;
  concept_rules?: Array<{ concept_id: string; used: boolean; role: string; required_to_save: boolean }>;
};
type JournalSummary = { trade_count: number; wins?: number; losses?: number; breakeven?: number; gross_profit?: string | null; gross_loss?: string | null; net_pl: string | null; net_r?: string | null; profit_factor: string | null; win_rate: string | null; risk_reward?: { average_winner_r?: string | null; average_loser_r?: string | null; realized_reward_risk?: string | null }; cumulative_r_curve?: { points: Array<{ cumulative_r: string }> } };
type JournalSettings = { mistake_tags: string[]; instruments?: Array<{ symbol: string; value_per_point: string }>; profile?: { min_trades_playbook: number } };
type JournalSortKey = "date" | "symbol" | "net_r" | "net_pl";
type JournalSortDirection = "asc" | "desc";
type TradeDraft = {
  trade_date: string; entry_time: string; symbol: string; direction: string; playbook_id: string;
  phase: string; status: string; entry_price: string; initial_stop: string; exit_price: string;
  size: string; fees: string; mae_price: string; mfe_price: string; mistake_tag: string;
  notes: string; concept_ids: string[]; concept_values: Record<string, string>;
  evidence_links: Record<string, string>;
};

const evidenceFields = [
  ["WEEKLY_DAILY", "Weekly / Daily"],
  ["H4_H1", "4H / 1H"],
  ["M15", "M15"],
  ["ENTRY", "Entry"],
  ["EXIT", "Exit"],
] as const;
const blankDraft: TradeDraft = {
  trade_date: "", entry_time: "", symbol: "", direction: "", playbook_id: "",
  phase: "", status: "TAKEN", entry_price: "", initial_stop: "", exit_price: "",
  size: "", fees: "0", mae_price: "", mfe_price: "", mistake_tag: "", notes: "",
  concept_ids: [], concept_values: {}, evidence_links: {},
};

async function responseError(response: Response): Promise<string> {
  try {
    const body: { detail?: unknown } = await response.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) return body.detail.map((item) =>
      typeof item === "object" && item !== null && "msg" in item ? String(item.msg) : "Invalid value",
    ).join("; ");
  } catch { /* use status fallback */ }
  return `Request failed (${response.status}). Please try again.`;
}
async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(await responseError(response));
  return (await response.json()) as T;
}
function toDraft(trade: Trade): TradeDraft {
  return {
    trade_date: trade.trade_date ?? "", entry_time: trade.entry_time ?? "",
    symbol: trade.symbol ?? "", direction: trade.direction ?? "",
    playbook_id: trade.playbook_id ?? "", phase: trade.phase ?? "",
    status: trade.status || "TAKEN", entry_price: trade.entry_price ?? "",
    initial_stop: trade.initial_stop ?? "", exit_price: trade.exit_price ?? "",
    size: trade.size ?? "", fees: trade.fees ?? "0", mae_price: trade.mae_price ?? "",
    mfe_price: trade.mfe_price ?? "", mistake_tag: trade.mistake_tag ?? "",
    notes: trade.notes ?? "", concept_ids: [...trade.concept_ids],
    concept_values: { ...(trade.concept_values ?? {}) },
    evidence_links: { ...trade.evidence_links },
  };
}
function inputPayload(draft: TradeDraft) {
  const nullable = (value: string) => value.trim() || null;
  return {
    trade_date: nullable(draft.trade_date), entry_time: nullable(draft.entry_time),
    symbol: nullable(draft.symbol), direction: nullable(draft.direction),
    playbook_id: nullable(draft.playbook_id), phase: nullable(draft.phase),
    status: draft.status, entry_price: nullable(draft.entry_price),
    initial_stop: nullable(draft.initial_stop), exit_price: nullable(draft.exit_price),
    size: nullable(draft.size), fees: draft.fees.trim() || "0",
    mae_price: nullable(draft.mae_price), mfe_price: nullable(draft.mfe_price),
    mistake_tag: nullable(draft.mistake_tag), notes: nullable(draft.notes),
    concept_ids: draft.concept_ids, concept_values: draft.concept_values,
    evidence_links: Object.fromEntries(
      Object.entries(draft.evidence_links).filter(([, value]) => value.trim()),
    ),
  };
}


function formatJournalDecimal(value: string | null | undefined): string {
  if (value == null || value.trim() === "") return "—";
  const match = value.trim().match(/^([+-]?)(\d+)(?:\.(\d*))?$/);
  if (!match) return value;
  const sign = match[1] === "-" ? "-" : "";
  const whole = match[2];
  const fraction = (match[3] ?? "").padEnd(3, "0");
  let cents = Number(fraction.slice(0, 2));
  if (Number(fraction[2]) >= 5) cents += 1;
  let roundedWhole = whole;
  if (cents === 100) { roundedWhole = (BigInt(whole) + 1n).toString(); cents = 0; }
  return sign + addThousands(roundedWhole) + "." + String(cents).padStart(2, "0");
}

function addThousands(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function signedDecimal(value: string | null | undefined): string {
  const text = formatJournalDecimal(value);
  if (text === "—" || text.startsWith("-")) return text;
  return Number(value) > 0 ? "+" + text : text;
}

function signedR(value: string | null | undefined): string {
  return value == null ? "—" : signedDecimal(value) + "R";
}

function adherenceText(value: string): string {
  const pct = Math.round(Number(value) * 1000) / 10;
  return (Number.isInteger(pct) ? pct.toFixed(0) : pct.toFixed(1)) + "%";
}

function formatJournalPrice(value: string | null | undefined, symbol: string | null): string {
  if (value == null || value.trim() === "") return "—";
  const raw = value.trim();
  const match = raw.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!match) return raw;
  const normalizedSymbol = (symbol ?? "").replace(/[^A-Z]/gi, "").toUpperCase();
  const precision = normalizedSymbol === "EURUSD" ? 5 : normalizedSymbol.includes("JPY") ? 3 : null;
  if (precision === null) return raw;
  const sign = match[1] === "-" ? "-" : "";
  const whole = match[2];
  const fraction = match[3] ?? "";
  const factor = 10n ** BigInt(precision);
  const retained = fraction.slice(0, precision).padEnd(precision, "0");
  let scaled = BigInt(whole) * factor + BigInt(retained || "0");
  if (Number(fraction[precision]) >= 5) scaled += 1n;
  const roundedWhole = scaled / factor;
  const roundedFraction = "." + (scaled % factor).toString().padStart(precision, "0");
  return sign + roundedWhole.toString() + roundedFraction;
}

function formatJournalDate(value: string | null): string {
  if (!value) return "—";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = Number(match[2]);
  if (month < 1 || month > 12) return value;
  return match[3] + " " + months[month - 1] + " " + match[1];
}

function localISODate(date: Date): string {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}
function datePresetRange(preset: "week" | "month" | "all", today = new Date()): { from_date: string; to_date: string } {
  const end = localISODate(today);
  if (preset === "all") return { from_date: "", to_date: "" };
  if (preset === "month") return { from_date: end.slice(0, 7) + "-01", to_date: end };
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return { from_date: localISODate(start), to_date: end };
}
const FOREX_CURRENCY_CODES = new Set(["USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "NZD", "CNY", "CNH", "HKD", "SGD", "SEK", "NOK", "DKK", "PLN", "CZK", "HUF", "TRY", "MXN", "ZAR", "ILS", "THB", "MYR", "IDR", "PHP", "TWD", "RUB", "RON", "ISK", "AED", "SAR", "KWD", "QAR", "BHD", "OMR", "JOD", "PKR", "INR", "KRW", "VND", "EGP", "NGN", "ARS", "CLP", "COP", "PEN", "UAH", "RSD", "BDT"]);
function isForexSymbol(symbol: string): boolean {
  const value = symbol.trim().toUpperCase();
  return value.length === 6 && FOREX_CURRENCY_CODES.has(value.slice(0, 3)) && FOREX_CURRENCY_CODES.has(value.slice(3, 6));
}
function isWeekendDate(value: string): boolean {
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || !parts.every(Number.isFinite)) return false;
  const day = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay();
  return day === 0 || day === 6;
}
function compareJournalDecimals(left: string, right: string): number {
  const parse = (value: string) => {
    const raw = value.trim();
    const negative = raw.startsWith("-");
    const unsigned = raw.startsWith("-") || raw.startsWith("+") ? raw.slice(1) : raw;
    const parts = unsigned.split(".");
    if (parts.length > 2 || !parts[0] || parts.some((part) => [...part].some((char) => char < "0" || char > "9"))) return null;
    return { negative, whole: parts[0], fraction: parts[1] ?? "" };
  };
  const a = parse(left);
  const b = parse(right);
  if (!a || !b) return Number(left) - Number(right);
  const scale = Math.max(a.fraction.length, b.fraction.length);
  const toScaled = (value: NonNullable<typeof a>) => {
    const magnitude = BigInt(value.whole + value.fraction.padEnd(scale, "0"));
    return value.negative ? -magnitude : magnitude;
  };
  const av = toScaled(a);
  const bv = toScaled(b);
  return av < bv ? -1 : av > bv ? 1 : 0;
}

function issueCountLabel(count: number, singular: string): string {
  return count + " " + (singular === "missing" ? "missing" : singular + (count === 1 ? "" : "s"));
}

function averageWinLossWidth(summary: JournalSummary | null): number {
  const winner = summary?.risk_reward?.average_winner_r;
  const loser = summary?.risk_reward?.average_loser_r;
  if (winner == null || loser == null) return 50;
  const winnerMagnitude = Math.abs(Number(winner));
  const loserMagnitude = Math.abs(Number(loser));
  const total = winnerMagnitude + loserMagnitude;
  return total > 0 ? Math.max(0, Math.min(100, winnerMagnitude / total * 100)) : 50;
}


function TradeSparkline({ points }: { points: Array<{ cumulative_r: string }> }) {
  if (points.length < 2) return null;
  const values = points.map((point) => Number(point.cumulative_r));
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const path = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 100;
    const y = 30 - ((value - min) / span) * 27;
    return (index === 0 ? "M" : "L") + x.toFixed(2) + " " + y.toFixed(2);
  }).join(" ");
  return <svg className="trade-kpi-sparkline" viewBox="0 0 100 32" preserveAspectRatio="none" aria-label="Cumulative R trend" role="img"><path d={path} /></svg>;
}

export default function TradePage({ initialTradeId, addTradeRequest = 0, initialAddTradeFocusTarget = null, filters = EMPTY_DASHBOARD_FILTERS, onFiltersChange = () => undefined }: { initialTradeId?: string | null; addTradeRequest?: number; initialAddTradeFocusTarget?: HTMLElement | null; filters?: DashboardFilters; onFiltersChange?: (filters: DashboardFilters) => void }) {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [options, setOptions] = useState<Options>({ concepts: [], playbooks: [] });
  const [playbooks, setPlaybooks] = useState<PlaybookDetail[]>([]);
  const [catalogConcepts, setCatalogConcepts] = useState<CatalogReference[]>([]);
  const [mistakeTags, setMistakeTags] = useState<string[]>([]);
  const [configuredInstrumentSymbols, setConfiguredInstrumentSymbols] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [summaryRefresh, setSummaryRefresh] = useState(0);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<JournalSortKey>("date");
  const [sortDirection, setSortDirection] = useState<JournalSortDirection>("desc");
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"Notes" | "Stats" | "Playbook">("Notes");
  const [summaryState, setSummaryState] = useState<{ key: string; value: JournalSummary | null; error: string }>({ key: "", value: null, error: "" });
  const [minTrades, setMinTrades] = useState(30);
  const rowTriggerRef = useRef<HTMLElement | null>(null);
  const drawerScrollTopRef = useRef<number | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const [editingId, setEditingId] = useState<string | null>(addTradeRequest > 0 ? "new" : null);
  const initialDraft = addTradeRequest > 0 ? { ...blankDraft, evidence_links: {} } : blankDraft;
  const [draft, setDraft] = useState<TradeDraft>(initialDraft);
  const initialDraftRef = useRef<TradeDraft>(initialDraft);
  const [evidenceMode, setEvidenceMode] = useState<"page" | "timeframe">("page");
  const [activeEvidenceSection, setActiveEvidenceSection] = useState("SUMMARY");
  const symbolRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const newTradeButtonRef = useRef<HTMLButtonElement>(null);
  const [editTrigger, setEditTrigger] = useState<HTMLElement | null>(initialAddTradeFocusTarget);
  const restoreFocusRef = useRef(false);
  const summaryQuery = useMemo(() => {
    const query = new URLSearchParams();
    if (filters.playbook_id) query.set("playbook_id", filters.playbook_id);
    if (filters.from_date) query.set("from_date", filters.from_date);
    if (filters.to_date) query.set("to_date", filters.to_date);
    if (filters.phase) query.set("phase", filters.phase);
    if (filters.status) query.set("status", filters.status);
    return query.toString();
  }, [filters.playbook_id, filters.from_date, filters.to_date, filters.phase, filters.status]);
  const summary = summaryState.key === summaryQuery ? summaryState.value : null;
  const summaryError = summaryState.key === summaryQuery ? summaryState.error : "";
  const grossProfit = Number(summary?.gross_profit ?? 0);
  const grossLoss = Number(summary?.gross_loss ?? 0);
  const grossTotal = grossProfit + grossLoss;
  const profitShareNeutral = !summary || summary.trade_count === 0 || grossTotal <= 0;
  const profitSharePercent = profitShareNeutral ? 0 : Math.max(0, Math.min(100, grossProfit / grossTotal * 100));
  const wins = summary?.wins ?? 0;
  const losses = summary?.losses ?? 0;
  const breakeven = summary?.breakeven ?? 0;
  const outcomeTotal = wins + losses + breakeven;
  const share = (n: number) => (outcomeTotal > 0 ? (n / outcomeTotal) * 100 : 0);
  const hasActiveFilters = Object.values(filters).some(Boolean) || search.trim().length > 0;

  async function loadData() {
    const [nextTrades, nextOptions, settings, nextPlaybooks, nextConcepts] = await Promise.all([
      requestJson<Trade[]>("/api/trades"),
      requestJson<Options>("/api/trade-options"),
      requestJson<JournalSettings>("/api/settings"),
      requestJson<PlaybookDetail[]>("/api/playbooks"),
      requestJson<CatalogReference[]>("/api/concepts"),
    ]);
    setTrades(nextTrades);
    setOptions(nextOptions);
    setMistakeTags(settings.mistake_tags);
    setMinTrades(settings.profile?.min_trades_playbook ?? 30);
    setConfiguredInstrumentSymbols((settings.instruments ?? []).map((item) => item.symbol));
    setPlaybooks(nextPlaybooks);
    setCatalogConcepts(nextConcepts);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson<Trade[]>("/api/trades"),
      requestJson<Options>("/api/trade-options"),
      requestJson<JournalSettings>("/api/settings"),
      requestJson<PlaybookDetail[]>("/api/playbooks"),
      requestJson<CatalogReference[]>("/api/concepts"),
    ]).then(([nextTrades, nextOptions, settings, nextPlaybooks, nextConcepts]) => {
      if (!active) return;
      setTrades(nextTrades);
      setOptions(nextOptions);
      setMistakeTags(settings.mistake_tags);
      setMinTrades(settings.profile?.min_trades_playbook ?? 30);
      setConfiguredInstrumentSymbols((settings.instruments ?? []).map((item) => item.symbol));
      setPlaybooks(nextPlaybooks);
      setCatalogConcepts(nextConcepts);
      if (initialTradeId) {
        const selected = nextTrades.find((item) => item.id === initialTradeId);
        if (selected) {
          setSelectedTradeId(selected.id);
          setDrawerTab("Notes");
        }
      }
    }).catch((reason: unknown) => {
      if (active) setLoadError(reason instanceof Error ? reason.message : "Journal could not be loaded.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initialTradeId]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/dashboard/aggregates" + (summaryQuery ? "?" + summaryQuery : ""), { signal: controller.signal })
      .then(async (response) => { if (!response.ok) throw new Error(await responseError(response)); return response.json(); })
      .then((result: { metrics?: JournalSummary | null }) => {
        if (!controller.signal.aborted) setSummaryState({ key: summaryQuery, value: result.metrics ?? null, error: "" });
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted && reason instanceof Error && reason.name !== "AbortError") {
          setSummaryState({ key: summaryQuery, value: null, error: reason.message });
        }
      });
    return () => controller.abort();
  }, [summaryQuery, summaryRefresh]);

  useEffect(() => {
    if (editingId !== null) {
      symbolRef.current?.focus();
      return;
    }
    if (restoreFocusRef.current) {
      restoreFocusRef.current = false;
      if (editTrigger?.isConnected) editTrigger.focus();
      else searchRef.current?.focus();
    }
  }, [editingId, editTrigger]);

  useEffect(() => {
    if (selectedTradeId !== null) drawerCloseRef.current?.focus();
    if (selectedTradeId === null && rowTriggerRef.current) {
      const trigger = rowTriggerRef.current;
      rowTriggerRef.current = null;
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
      if (drawerScrollTopRef.current !== null && drawerScrollTopRef.current > 0) {
        window.scrollTo(0, drawerScrollTopRef.current);
        drawerScrollTopRef.current = null;
      }
    }
  }, [selectedTradeId]);

  const filteredTrades = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return trades.filter((trade) => (!filters.playbook_id || trade.playbook_id === filters.playbook_id) && (!filters.from_date || (trade.trade_date ?? "") >= filters.from_date) && (!filters.to_date || (trade.trade_date ?? "") <= filters.to_date) && (!filters.phase || trade.phase === filters.phase) && (!filters.status || trade.status === filters.status) && (!query || [
      String(trade.sequence), trade.trade_date ?? "", trade.symbol ?? "",
      trade.direction ?? "", trade.playbook?.name ?? "", trade.playbook_id ?? "",
      trade.status, trade.phase ?? "",
    ].some((value) => value.toLocaleLowerCase().includes(query))));
  }, [filters, search, trades]);
  const sortedTrades = useMemo(() => {
    const direction = sortDirection === "asc" ? 1 : -1;
    return [...filteredTrades].sort((a, b) => {
      let comparison = 0;
      if (sortKey === "date" || sortKey === "symbol") {
        const av = sortKey === "date" ? a.trade_date : a.symbol;
        const bv = sortKey === "date" ? b.trade_date : b.symbol;
        if (!av || !bv) {
          if (!av && bv) return 1;
          if (av && !bv) return -1;
        } else comparison = av.localeCompare(bv);
      } else {
        const av = sortKey === "net_r" ? a.calculation?.r_multiple : a.calculation?.net_pl;
        const bv = sortKey === "net_r" ? b.calculation?.r_multiple : b.calculation?.net_pl;
        if (av == null || bv == null) {
          if (av == null && bv != null) return 1;
          if (av != null && bv == null) return -1;
        } else comparison = compareJournalDecimals(av, bv);
      }
      return comparison === 0 ? b.sequence - a.sequence : comparison * direction;
    });
  }, [filteredTrades, sortDirection, sortKey]);

  const editingTrade = trades.find((item) => item.id === editingId) ?? null;
  const editorPlaybook = playbooks.find((item) => item.id === draft.playbook_id) ?? null;
  const editorConceptCatalog = [...catalogConcepts, ...options.concepts, ...(editingTrade?.concepts ?? [])].filter(
    (concept, index, all) => all.findIndex((item) => item.id === concept.id) === index,
  );
  const editorAvailableConcepts = editorConceptCatalog.filter(
    (concept) => !concept.is_archived || draft.concept_ids.includes(concept.id),
  );
  const editorPlaybookConcepts = editorPlaybook
    ? editorPlaybook.selected_concept_ids
        .map((id) => {
          const concept = editorConceptCatalog.find((item) => item.id === id);
          if (!concept) return null;
          const rule = editorPlaybook.concept_rules?.find((item) => item.concept_id === id);
          return {
            ...concept,
            role: rule?.role ?? "TAG",
            required_to_save: rule?.required_to_save ?? false,
          };
        })
        .filter((concept) => concept !== null)
    : [];
  const editorOutsideConcepts = editorAvailableConcepts
    .filter((concept) => !editorPlaybook?.selected_concept_ids.includes(concept.id))
    .map((concept) => ({ ...concept, role: "TAG", required_to_save: false }));
  const savedInstrumentSymbols = [...new Set(
    configuredInstrumentSymbols.map((symbol) => symbol.trim().toUpperCase()).filter(Boolean),
  )].sort();
  const dateWarning = draft.trade_date && draft.status === "TAKEN" && draft.trade_date > localISODate(new Date())
    ? "Future date. Check before saving."
    : isForexSymbol(draft.symbol) && isWeekendDate(draft.trade_date)
      ? "Weekend date. Check before saving."
      : "";

  function openTrade(trade: Trade, trigger: HTMLElement) {
    rowTriggerRef.current = trigger;
    drawerScrollTopRef.current = window.scrollY;
    setNotice("");
    setSelectedTradeId(trade.id); setDrawerTab("Notes");
  }
  function closeDrawer() { setSelectedTradeId(null); }
  async function handleDeleteTrade() {
    const selected = trades.find((item) => item.id === selectedTradeId);
    if (!selected || deleting) return;
    const description = selected.symbol ? ` (${selected.symbol})` : "";
    if (!window.confirm(`Permanently delete Trade #${selected.sequence}${description}? Its evidence links and Concept entries will also be deleted. This cannot be undone.`)) return;
    setDeleting(true);
    setError("");
    try {
      await requestJson<{ deleted: boolean; id: string }>(`/api/trades/${selected.id}`, { method: "DELETE" });
      setSelectedTradeId(null);
      setNotice(`Trade #${selected.sequence} deleted.`);
      setSummaryRefresh((value) => value + 1);
      try {
        await loadData();
        setLoadError("");
      } catch (reason) {
        setLoadError(reason instanceof Error ? reason.message : "Journal could not be refreshed.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Trade could not be deleted.");
    } finally {
      setDeleting(false);
    }
  }
  function startNew() {
    const nextDraft = { ...blankDraft, evidence_links: {} };
    initialDraftRef.current = nextDraft;
    setEditTrigger(newTradeButtonRef.current);
    setEditingId("new"); setDraft(nextDraft);
    setEvidenceMode("page"); setActiveEvidenceSection("SUMMARY");
    setError(""); setNotice("");
  }
  function handleEditTrade(event: MouseEvent<HTMLButtonElement>) {
    const trade = trades.find((item) => item.id === selectedTradeId);
    if (!trade) return;
    setEditTrigger(event.currentTarget);
    editTrade(trade);
  }
  function editTrade(trade: Trade) {
    const nextDraft = toDraft(trade);
    initialDraftRef.current = nextDraft;
    setEditingId(trade.id); setDraft(nextDraft);
    setEvidenceMode("page"); setActiveEvidenceSection("SUMMARY");
    setError(""); setNotice("");
  }
  function cancelEdit() {
    if (saving) return;
    const hasUnsavedChanges = JSON.stringify(draft) !== JSON.stringify(initialDraftRef.current);
    if (hasUnsavedChanges && !window.confirm("Discard your unsaved trade changes?")) return;
    restoreFocusRef.current = true;
    setEditingId(null); setDraft(blankDraft); setError("");
  }
  function applyDatePreset(preset: "week" | "month" | "all") {
    onFiltersChange({ ...filters, ...datePresetRange(preset) });
  }
  function toggleSort(key: JournalSortKey) {
    if (sortKey === key) setSortDirection((current) => current === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDirection(key === "date" ? "desc" : "asc");
    }
  }
  async function retryLoad() {
    setLoading(true);
    setLoadError("");
    try {
      await loadData();
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason.message : "Journal could not be loaded.");
    } finally {
      setLoading(false);
    }
  }
  function update<K extends keyof TradeDraft>(key: K, value: TradeDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  function updateEvidence(key: string, value: string) {
    setDraft((current) => ({
      ...current, evidence_links: { ...current.evidence_links, [key]: value },
    }));
  }
  function toggleConcept(id: string, checked: boolean) {
    setDraft((current) => ({
      ...current,
      concept_ids: checked
        ? [...current.concept_ids, id]
        : current.concept_ids.filter((item) => item !== id),
      concept_values: checked ? current.concept_values : Object.fromEntries(
        Object.entries(current.concept_values).filter(([key]) => key !== id),
      ),
    }));
  }
  function updateConceptValue(id: string, value: string) {
    setDraft((current) => {
      const concept_values = { ...current.concept_values };
      if (value.trim()) concept_values[id] = value;
      else delete concept_values[id];
      const present = value.trim().length > 0;
      return {
        ...current,
        concept_values,
        concept_ids: present
          ? current.concept_ids.includes(id) ? current.concept_ids : [...current.concept_ids, id]
          : current.concept_ids.filter((item) => item !== id),
      };
    });
  }

  async function saveTrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const isNew = editingId === "new";
    const incompleteDraft = [draft.trade_date, draft.symbol, draft.direction, draft.playbook_id, draft.entry_price, draft.initial_stop, draft.exit_price].some((value) => !value.trim());
    try {
      await requestJson<Trade>(
        isNew ? "/api/trades" : `/api/trades/${editingId}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(inputPayload(draft)),
        },
      );
      restoreFocusRef.current = true;
      setEditingId(null); setDraft(blankDraft); initialDraftRef.current = blankDraft;
      setNotice(isNew ? (incompleteDraft ? "Trade draft saved to the journal." : "Trade saved to the journal.") : "Trade updated.");
      try {
        await loadData();
        setLoadError("");
      } catch (reason) {
        setLoadError(reason instanceof Error ? reason.message : "Journal could not be refreshed.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Trade could not be saved.");
    } finally { setSaving(false); }
  }

  return (
    <div className="trade-page">
      <header className="trade-toolbar">
        <button ref={newTradeButtonRef} className="trade-primary" type="button" onClick={startNew} disabled={saving}>+ Add trade</button>
      </header>
      {notice && selectedTradeId === null && <div className="trade-feedback" role="status">{notice}</div>}
      <div className="trade-filter-bar" aria-label="Journal filters">
        <label className="trade-search"><span>Search</span><input ref={searchRef} aria-label="Search trades" placeholder="Search journal…" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label>Playbook<select value={filters.playbook_id} onChange={(e) => onFiltersChange({ ...filters, playbook_id: e.target.value })}><option value="">All playbooks</option>{options.playbooks.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}{filters.playbook_id && !options.playbooks.some((item) => item.id === filters.playbook_id) && <option value={filters.playbook_id}>{filters.playbook_id} · historical</option>}</select></label>
        <label>Phase<select value={filters.phase} onChange={(e) => onFiltersChange({ ...filters, phase: e.target.value as DashboardFilters["phase"] })}><option value="">All phases</option><option value="BACKTEST">Backtest</option><option value="FORWARD_TEST">Forward test</option></select></label>
        <label>Status<select value={filters.status} onChange={(e) => onFiltersChange({ ...filters, status: e.target.value as DashboardFilters["status"] })}><option value="">All statuses</option><option value="TAKEN">Taken</option><option value="MISSED">Missed</option></select></label>
        <label>From<input type="date" value={filters.from_date} onChange={(e) => onFiltersChange({ ...filters, from_date: e.target.value })}/></label>
        <label>To<input type="date" value={filters.to_date} onChange={(e) => onFiltersChange({ ...filters, to_date: e.target.value })}/></label>
        <div className="trade-date-presets" aria-label="Date presets">
          <button type="button" aria-pressed={filters.from_date === datePresetRange("week").from_date && filters.to_date === datePresetRange("week").to_date} onClick={() => applyDatePreset("week")}>This week</button>
          <button type="button" aria-pressed={filters.from_date === datePresetRange("month").from_date && filters.to_date === datePresetRange("month").to_date} onClick={() => applyDatePreset("month")}>This month</button>
          <button type="button" aria-pressed={!filters.from_date && !filters.to_date} onClick={() => applyDatePreset("all")}>All</button>
        </div>
        {hasActiveFilters && (trades.length === 0 || sortedTrades.length > 0) && <button type="button" onClick={() => { onFiltersChange({ playbook_id: "", from_date: "", to_date: "", phase: "", status: "" }); setSearch(""); }}>Clear filters</button>}
      </div>
      {summary && summary.trade_count < minTrades && (
        <p className="trade-early-notice" role="status">
          <span aria-hidden="true">ⓘ</span> Early data: {summary.trade_count} of {minTrades} trades. Results may change as you log more.
        </p>
      )}
      <section className="trade-kpis" aria-label="Journal key performance indicators">
        <article className="trade-kpi-net">
          <span>Net P/L</span>
          <strong className={summary?.net_pl == null ? "" : Number(summary.net_pl) >= 0 ? "trade-positive" : "trade-negative"}>{signedDecimal(summary?.net_pl)}</strong>
          <div className="trade-kpi-visual"><TradeSparkline points={summary?.cumulative_r_curve?.points ?? []} /></div>
          <small>{summary ? "Net R " + signedR(summary.net_r) + " · " + summary.trade_count + " counted trades" : "Filtered population"}</small>
        </article>
        <article>
          <span>Profit factor</span>
          <strong>{formatJournalDecimal(summary?.profit_factor)}</strong>
          <div className="trade-kpi-visual">
            <div className="trade-stack-bar" role="img" aria-label={profitShareNeutral ? "No profit or loss yet" : "Gross profit share " + profitSharePercent.toFixed(0) + "%"}>
              {!profitShareNeutral && <><i className="win" style={{ width: profitSharePercent + "%" }} /><i className="loss" style={{ width: 100 - profitSharePercent + "%" }} /></>}
            </div>
          </div>
          <small>Gross profit ÷ gross loss</small>
        </article>
        <article>
          <span>Trade win %</span>
          <strong>{summary?.win_rate == null ? "—" : (Number(summary.win_rate) * 100).toFixed(1) + "%"}</strong>
          <div className="trade-kpi-visual">
            <div className="trade-stack-bar" role="img" aria-label={"Wins " + wins + ", losses " + losses + ", breakeven " + breakeven}>
              <i className="win" style={{ width: share(wins) + "%" }} /><i className="flat" style={{ width: share(breakeven) + "%" }} /><i className="loss" style={{ width: share(losses) + "%" }} />
            </div>
          </div>
          <small>W {wins} · L {losses} · BE {breakeven}</small>
        </article>
        <article>
          <span>Payoff ratio</span>
          <strong>{formatJournalDecimal(summary?.risk_reward?.realized_reward_risk)}</strong>
          <div className="trade-kpi-visual">
            <div className="trade-stack-bar" role="img" aria-label="Average win versus average loss">
              <i className="win" style={{ width: averageWinLossWidth(summary) + "%" }} /><i className="loss" style={{ width: 100 - averageWinLossWidth(summary) + "%" }} />
            </div>
          </div>
          <small><span>Avg win {signedR(summary?.risk_reward?.average_winner_r)}</span><span>Avg loss {signedR(summary?.risk_reward?.average_loser_r)}</span></small>
        </article>
      </section>
      {summaryError && <p className="trade-state" role="status">Journal summary unavailable: {summaryError}</p>}

      {error && editingId === null && <div className="trade-feedback trade-feedback-error" role="alert">{error}</div>}
      {notice && selectedTradeId === null && <div className="trade-feedback" role="status">{notice}</div>}

      {selectedTradeId !== null && (() => {
        const selected = trades.find((item) => item.id === selectedTradeId);
        if (!selected) return null;
        const index = sortedTrades.findIndex((item) => item.id === selected.id);
        const result = selected.calculation;
        const adherence = selected.adherence;
        const sections: Array<[string, string]> = [["SUMMARY", "Summary"], ...evidenceFields.map(([key, label]): [string, string] => [key, label])];
        const sectionContent = (key: string, label: string) => key === "SUMMARY"
          ? <article className="trade-evidence-section"><h4>{label}</h4><p>{selected.notes?.trim() || "No summary notes recorded."}</p></article>
          : <article className="trade-evidence-section"><h4>{label}</h4>{selected.evidence_links[key] ? <a href={selected.evidence_links[key]} target="_blank" rel="noreferrer">{selected.evidence_links[key]}</a> : <p>No {label} link recorded.</p>}</article>;
        const groups: Array<[string, TradeDiagnostic[]]> = [
          ["Excluded from all statistics", selected.diagnostics.exclusions],
          ["Warnings — record still counted", selected.diagnostics.warnings],
          ["Omitted from specific analysis", selected.diagnostics.analysis_omissions],
        ];
        return <div className="trade-drawer-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDrawer(); }}>
          <section className="trade-drawer" role="dialog" aria-modal={editingId === null} aria-labelledby="trade-drawer-title" onKeyDown={(event) => { if (event.key === "Escape" && editingId === null) closeDrawer(); }}>
            <header className="trade-drawer-header">
              <div className="trade-drawer-navigation">
                <button type="button" onClick={() => { const next = sortedTrades[index - 1]; if (next) setSelectedTradeId(next.id); }} disabled={index <= 0} aria-label="Newer trade">‹</button>
                <button type="button" onClick={() => { const next = sortedTrades[index + 1]; if (next) setSelectedTradeId(next.id); }} disabled={index < 0 || index >= sortedTrades.length - 1} aria-label="Older trade">›</button>
              </div>
              <div className="trade-drawer-title"><span>Trade #{selected.sequence}</span><h2 id="trade-drawer-title">{selected.symbol ?? "Unspecified symbol"}</h2><span className="trade-direction-pill">{selected.direction ?? "Direction not set"}</span><p>{selected.trade_date ?? "Date not set"}{selected.entry_time ? " · " + selected.entry_time : ""} · {selected.phase ?? "Phase not set"}</p></div>
              <span className={selected.status === "MISSED" ? "trade-status missed" : "trade-status"}>{selected.status}</span>
              <button type="button" className="trade-secondary" onClick={handleEditTrade} disabled={deleting}>Edit trade</button>
              <button type="button" className="trade-danger" onClick={handleDeleteTrade} disabled={deleting}>{deleting ? "Deleting…" : "Delete trade"}</button>
              <button ref={drawerCloseRef} type="button" className="trade-drawer-close" onClick={closeDrawer} aria-label="Close trade details">×</button>
            </header>
            {notice && <div className="trade-feedback trade-drawer-feedback" role="status">{notice}</div>}
            {error && editingId === null && <div className="trade-feedback trade-feedback-error" role="alert">{error}</div>}
            <div className="trade-result-strip"><span>Net result</span><strong className={result?.r_multiple == null ? "" : Number(result.r_multiple) >= 0 ? "trade-positive" : "trade-negative"}>{result?.r_multiple == null ? "—" : formatJournalDecimal(result.r_multiple) + "R"}</strong><span className={result?.net_pl == null ? "" : Number(result.net_pl) >= 0 ? "trade-positive" : "trade-negative"}>{result?.net_pl == null ? "Net P/L —" : "Net P/L " + formatJournalDecimal(result.net_pl)}</span><span>{adherence?.rule_adherence == null ? "Adherence —" : "Adherence " + (Number(adherence.rule_adherence) * 100).toFixed(1) + "%"}</span><span>{adherence ? "Rules " + adherence.rules_met + "/" + adherence.rules_required : "Rules —"}</span></div>
            <div className="trade-drawer-tabs" role="tablist" aria-label="Trade details">
              {(["Notes", "Stats", "Playbook"] as const).map((tab) => <button key={tab} type="button" role="tab" aria-selected={drawerTab === tab} className={drawerTab === tab ? "active" : ""} onClick={() => setDrawerTab(tab)}>{tab}</button>)}
            </div>
            {drawerTab === "Notes" ? <section className="trade-drawer-content" aria-label="Evidence and notes">
              <div className="trade-drawer-section-heading"><h3>Evidence and notes</h3><div className="trade-evidence-mode" role="group" aria-label="Evidence layout"><button type="button" aria-pressed={evidenceMode === "page"} className={evidenceMode === "page" ? "is-active" : ""} onClick={() => setEvidenceMode("page")}>Whole page</button><button type="button" aria-pressed={evidenceMode === "timeframe"} className={evidenceMode === "timeframe" ? "is-active" : ""} onClick={() => setEvidenceMode("timeframe")}>By timeframe</button></div></div>
              {evidenceMode === "timeframe" && <div className="trade-evidence-tabs" role="tablist" aria-label="Evidence sections">{sections.map(([key, label]) => <button type="button" role="tab" aria-selected={activeEvidenceSection === key} className={activeEvidenceSection === key ? "is-active" : ""} key={key} onClick={() => setActiveEvidenceSection(key)}>{label}{(key === "SUMMARY" ? selected.notes : selected.evidence_links[key]) ? " •" : ""}</button>)}</div>}
              {evidenceMode === "page" ? <><div className="trade-evidence-stack">{sections.slice(0, 4).map(([key, label]) => <div key={key}>{sectionContent(key, label)}</div>)}</div><div className="trade-evidence-entry-exit">{sections.slice(4).map(([key, label]) => <div key={key}>{sectionContent(key, label)}</div>)}</div></> : <div className="trade-evidence-focused">{(() => { const active = sections.find(([key]) => key === activeEvidenceSection) ?? ["SUMMARY", "Summary"]; return sectionContent(active[0], active[1]); })()}</div>}
            </section> : drawerTab === "Stats" ? <section className="trade-drawer-content" aria-label="Trade statistics">
              <h3>Trade statistics</h3><div className="trade-stat-grid">{[["Entry", selected.entry_price], ["Initial stop (1R)", selected.initial_stop], ["Exit", selected.exit_price], ["Size", selected.size], ["Fees + slippage", selected.fees], ["MAE price", selected.mae_price], ["MFE price", selected.mfe_price], ["Net P/L", result?.net_pl ?? null], ["Net R", result?.r_multiple ?? null], ["Outcome", result?.outcome ?? null]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{["Entry", "Initial stop (1R)", "Exit", "MAE price", "MFE price"].includes(String(label)) ? formatJournalPrice(value == null ? null : String(value), selected.symbol) : ["Size", "Fees + slippage", "Net P/L", "Net R"].includes(String(label)) ? formatJournalDecimal(value == null ? null : String(value)) : value ?? "—"}</strong></div>)}</div>
              <section className="trade-diagnostics" aria-label="Trade diagnostics"><strong>Workbook data check</strong>{groups.map(([label, items]) => <div key={label} className="trade-diagnostic-group"><strong>{label}</strong>{items.length ? <ul>{items.map((item) => <li key={item.code}><span>{item.field ?? "Record"}</span><p>{item.message}</p></li>)}</ul> : <p>None</p>}</div>)}</section><p className="trade-list-note">MAE and MFE are shown as their stored prices. This Trade detail response does not expose normalized per-Trade excursion R values, so the Journal does not calculate them in the browser.</p>
              <button type="button" className="trade-primary" onClick={handleEditTrade}>Edit numeric fields</button>
            </section> : <section className="trade-drawer-content" aria-label="Playbook checklist">
              <h3>Playbook checklist</h3><p>{selected.playbook?.name ?? "No Playbook assigned"}{selected.playbook?.is_archived ? " · Archived" : ""}</p>
              <div className="trade-stat-grid"><div><span>Rules met</span><strong>{adherence ? adherence.rules_met + "/" + adherence.rules_required : "—"}</strong></div><div><span>Rule adherence</span><strong>{adherence?.rule_adherence == null ? "—" : (Number(adherence.rule_adherence) * 100).toFixed(1) + "%"}</strong></div><div><span>Veto count</span><strong>{adherence?.veto_count ?? "—"}</strong></div><div><span>Extra concepts</span><strong>{adherence?.extra_concept_count ?? "—"}</strong></div><div><span>Plan followed</span><strong>{adherence?.plan_followed == null ? "—" : adherence.plan_followed ? "Yes" : "No"}</strong></div></div>
              {(() => {
                const detail = playbooks.find((item) => item.id === selected.playbook_id);
                const concepts = catalogConcepts;
                const ruleConcepts = (detail?.selected_concept_ids ?? []).map((id) => concepts.find((item) => item.id === id)).filter((item): item is CatalogReference => Boolean(item));
                const roles: Array<[string, string]> = [["REQUIRED", "Required"], ["ANY_OF", "Any of"], ["VETO", "Veto"], ["TAG", "Tag"]];
                return <>{roles.map(([role, label]) => {
                  const items = ruleConcepts.filter((item) => item.role?.toUpperCase().replaceAll(" ", "_") === role);
                  return items.length ? <section className="trade-playbook-role" key={role}><h4>{label}</h4>{items.map((item) => <div className="trade-playbook-item" key={item.id}><span className={selected.concept_ids.includes(item.id) ? "is-present" : "is-missing"}>{selected.concept_ids.includes(item.id) ? "✓" : "—"}</span><strong>{item.name}</strong>{item.is_archived && <small>Archived</small>}</div>)}</section> : null;
                })}{!detail && <p className="trade-list-note">The selected Playbook definition is unavailable for this record.</p>}</>;
              })()}
              <h4>Other Concepts present on this Trade</h4><div className="trade-concept-options">{selected.concepts.filter((concept) => !playbooks.find((item) => item.id === selected.playbook_id)?.selected_concept_ids.includes(concept.id)).map((concept) => <span className={concept.is_archived ? "trade-concept-chip archived" : "trade-concept-chip"} key={concept.id}>{concept.name}{concept.is_archived ? " · Archived" : ""}</span>)}</div>
              {playbooks.find((item) => item.id === selected.playbook_id)?.written_rules && <p className="trade-list-note">{playbooks.find((item) => item.id === selected.playbook_id)?.written_rules}</p>}
            </section>}
          </section>
        </div>;
      })()}
      {editingId !== null && (
        <div className="trade-editor-overlay trade-editor-overlay-new">
          <section
            className="trade-card trade-editor"
            role="dialog"
            aria-modal="true"
            aria-labelledby="trade-editor-title"
            onKeyDown={(event) => { if (event.key === "Escape" && !saving) cancelEdit(); }}
          >
            <form id="trade-editor-form" className="trade-editor-form" onSubmit={saveTrade}>
            <div className="trade-editor-topbar">
              <div className="trade-editor-heading">
                <h2 id="trade-editor-title">{editingId === "new" ? "Add trade" : "Edit trade"}</h2>
                <p>Unfinished trades stay out of statistics until required prices are filled.</p>
              </div>
              <div className="trade-editor-topbar-actions">
                <div className="trade-editor-result-pill" aria-live="polite">
                  <span>Result:</span>
                  {editingTrade?.calculation?.r_multiple != null ? <strong>{formatJournalDecimal(editingTrade.calculation.r_multiple)}R</strong> : <strong>pending</strong>}
                  {editingTrade?.calculation?.net_pl != null && <span>{formatJournalDecimal(editingTrade.calculation.net_pl)} P/L</span>}
                </div>
                <button className="trade-primary" type="submit" form="trade-editor-form" disabled={saving}>
                  {saving ? "Saving…" : "Save trade"}
                </button>
                <button className="trade-editor-close" type="button" onClick={cancelEdit} disabled={saving} aria-label="Close trade editor">×</button>
              </div>
            </div>
            {error && <div className="trade-feedback trade-feedback-error" role="alert">{error}</div>}

            <div className="trade-editor-selector-bar trade-editor-identity" aria-label="Trade identity and classification">
                <label className="trade-field">
                  <span>Symbol <em aria-hidden="true">*</em></span>
                  <input ref={symbolRef} className="trade-symbol-input" aria-required="true" list="trade-editor-saved-instruments" value={draft.symbol}
                    onChange={(e) => update("symbol", e.target.value.toUpperCase())} />
                  <datalist id="trade-editor-saved-instruments">
                    {savedInstrumentSymbols.map((symbol) => <option key={symbol} value={symbol} />)}
                  </datalist>
                </label>
                <div className="trade-field">
                  <span>Direction <em aria-hidden="true">*</em></span>
                  <div className="trade-editor-direction" role="group" aria-label="Direction" aria-required="true">
                    <button type="button" aria-pressed={draft.direction === "LONG"} className={draft.direction === "LONG" ? "is-active" : ""} onClick={() => update("direction", "LONG")}>
                      Long{draft.direction === "LONG" && <span aria-hidden="true"> ✓</span>}
                    </button>
                    <button type="button" aria-pressed={draft.direction === "SHORT"} className={draft.direction === "SHORT" ? "is-active" : ""} onClick={() => update("direction", "SHORT")}>
                      Short{draft.direction === "SHORT" && <span aria-hidden="true"> ✓</span>}
                    </button>
                  </div>
                </div>
                <label className="trade-field trade-date-field">
                  <span>Date <em aria-hidden="true">*</em></span>
                  <input type="date" aria-required="true" value={draft.trade_date} className={dateWarning ? "has-warning" : undefined}
                    aria-describedby={dateWarning ? "trade-date-warning" : undefined}
                    onChange={(e) => update("trade_date", e.target.value)} />
                  <div id="trade-date-warning" className="trade-date-warning" role="status" aria-live="polite">
                    {dateWarning && <><span aria-hidden="true">⚠</span> {dateWarning}</>}
                  </div>
                </label>
                <label className="trade-field">
                  <span>Time</span>
                  <input type="time" value={draft.entry_time} onChange={(e) => update("entry_time", e.target.value)} />
                </label>
                <label className="trade-field">
                  <span>Playbook <em aria-hidden="true">*</em></span>
                  <select aria-required="true" value={draft.playbook_id} onChange={(e) => update("playbook_id", e.target.value)}>
                    <option value="">Select playbook</option>
                    {options.playbooks.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    {draft.playbook_id && !options.playbooks.some((item) => item.id === draft.playbook_id) && (
                      <option value={draft.playbook_id}>{editingTrade?.playbook?.name ?? draft.playbook_id} — archived historical reference</option>
                    )}
                  </select>
                  {editingTrade?.playbook?.is_archived && draft.playbook_id === editingTrade.playbook_id && (
                    <small className="trade-archived-note">Archived historical Playbook; choose an active Playbook to replace it.</small>
                  )}
                </label>
                <label className="trade-field">
                  <span>Phase</span>
                  <select value={draft.phase} onChange={(e) => update("phase", e.target.value)}>
                    <option value="">Select phase</option>
                    <option value="BACKTEST">Backtest</option>
                    <option value="FORWARD_TEST">Forward test</option>
                  </select>
                </label>
                <label className="trade-field">
                  <span>Status</span>
                  <select value={draft.status} onChange={(e) => update("status", e.target.value)}>
                    <option value="TAKEN">Taken</option>
                    <option value="MISSED">Missed</option>
                  </select>
                </label>
              </div>

              <div className="trade-editor-layout">
                <aside className="trade-editor-sidebar">
                  <fieldset className="trade-editor-section trade-editor-prices">
                    <legend>Prices & sizing</legend>
                    <div className="trade-editor-price-grid">
                      {([
                        ["entry_price", "Entry"],
                        ["initial_stop", "Initial stop (1R)"],
                        ["exit_price", "Exit"],
                        ["size", "Size"],
                      ] as const).map(([key, label]) => (
                        <label className="trade-field" key={key}>
                          <span>{label}{key !== "size" && <>{" "}<em aria-hidden="true">*</em></>}</span>
                          <input inputMode="decimal" type="text" aria-required={key !== "size"} value={draft[key]} onChange={(e) => update(key, e.target.value)} />
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <section className="trade-playbook-checklist" aria-label="Playbook checklist">
                    <div className="trade-playbook-checklist-heading">
                      <div><h3>Playbook checklist</h3><span>{editorPlaybook?.name ?? "Select a Playbook"}</span></div>
                      {(() => {
                        const required = editorPlaybookConcepts.filter((concept) => concept.role === "REQUIRED");
                        const completed = required.filter((concept) => draft.concept_ids.includes(concept.id)).length;
                        return <span className={required.length > 0 && completed === required.length ? "trade-required-progress is-complete" : "trade-required-progress"}>Required {completed}/{required.length}{required.length > 0 && completed === required.length ? " ✓" : ""}</span>;
                      })()}
                    </div>
                    {!editorPlaybook && <p className="trade-playbook-checklist-note">Choose a Playbook to see its selected concepts and rule groups.</p>}
                    {editorPlaybook && (["REQUIRED", "ANY_OF", "VETO", "TAG"] as const).map((role) => {
                      const roleConcepts = editorPlaybookConcepts.filter((concept) => concept.role === role);
                      if (!roleConcepts.length) return null;
                      const roleLabel = role === "REQUIRED" ? "Required" : role === "ANY_OF" ? "Any of" : role === "VETO" ? "Veto" : "Tag";
                      const roleMeaning = role === "REQUIRED" ? "Must be present" : role === "ANY_OF" ? "At least one must be present" : role === "VETO" ? "Breaks if present" : "Descriptive only";
                      return <div className="trade-playbook-role-group" key={role}>
                        <div className="trade-playbook-role-heading"><strong>{roleLabel}</strong><span>{roleMeaning}</span></div>
                        <div className="trade-playbook-role-options">
                          {roleConcepts.map((concept) => {
                            const checked = draft.concept_ids.includes(concept.id);
                            const inputType = concept.input_type ?? "CHECKBOX";
                            const disabled = concept.is_archived && !checked;
                            return <label className={[`trade-concept-option`, concept.is_archived && "archived", inputType === "DROPDOWN" && "is-dropdown"].filter(Boolean).join(" ")} key={concept.id} title={concept.id} data-id={concept.id}>
                              <span className="trade-concept-input">
                                {inputType === "CHECKBOX" ? (
                                  <input type="checkbox" checked={checked} disabled={disabled}
                                    onChange={(e) => toggleConcept(concept.id, e.target.checked)} />
                                ) : inputType === "NUMBER" ? (
                                  <input type="number" step="any" aria-label={concept.name}
                                    value={draft.concept_values[concept.id] ?? ""} disabled={disabled}
                                    onChange={(e) => updateConceptValue(concept.id, e.target.value)} />
                                ) : inputType === "TEXT" ? (
                                  <input type="text" aria-label={concept.name}
                                    value={draft.concept_values[concept.id] ?? ""} disabled={disabled}
                                    onChange={(e) => updateConceptValue(concept.id, e.target.value)} />
                                ) : (
                                  <select aria-label={concept.name} value={draft.concept_values[concept.id] ?? ""}
                                    disabled={disabled}
                                    onChange={(e) => updateConceptValue(concept.id, e.target.value)}>
                                    <option value="">Select…</option>
                                    {(concept.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
                                  </select>
                                )}
                              </span>
                              <span><strong>{concept.name}{concept.required_to_save ? <>{" "}<em aria-label="Required">*</em></> : ""}</strong>{concept.is_archived && <small>Archived</small>}</span>
                              {concept.is_archived && <span className="trade-archived-label">Archived</span>}
                            </label>;
                          })}
                        </div>
                      </div>;
                    })}
                    {editorOutsideConcepts.length > 0 && (
                      <details className="trade-playbook-outside">
                        <summary>Concepts outside this Playbook</summary>
                        <div className="trade-playbook-role-options">
                          {editorOutsideConcepts.map((concept) => {
                            const checked = draft.concept_ids.includes(concept.id);
                            const inputType = concept.input_type ?? "CHECKBOX";
                            const disabled = concept.is_archived && !checked;
                            return <label className={[`trade-concept-option`, concept.is_archived && "archived", inputType === "DROPDOWN" && "is-dropdown"].filter(Boolean).join(" ")} key={concept.id} title={concept.id} data-id={concept.id}>
                              <span className="trade-concept-input">
                                {inputType === "CHECKBOX" ? (
                                  <input type="checkbox" checked={checked} disabled={disabled}
                                    onChange={(e) => toggleConcept(concept.id, e.target.checked)} />
                                ) : inputType === "NUMBER" ? (
                                  <input type="number" step="any" aria-label={concept.name}
                                    value={draft.concept_values[concept.id] ?? ""} disabled={disabled}
                                    required={Boolean(concept.required_to_save)}
                                    onChange={(e) => updateConceptValue(concept.id, e.target.value)} />
                                ) : inputType === "TEXT" ? (
                                  <input type="text" aria-label={concept.name}
                                    value={draft.concept_values[concept.id] ?? ""} disabled={disabled}
                                    required={Boolean(concept.required_to_save)}
                                    onChange={(e) => updateConceptValue(concept.id, e.target.value)} />
                                ) : (
                                  <select aria-label={concept.name} value={draft.concept_values[concept.id] ?? ""}
                                    disabled={disabled} required={Boolean(concept.required_to_save)}
                                    onChange={(e) => updateConceptValue(concept.id, e.target.value)}>
                                    <option value="">Select…</option>
                                    {(concept.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
                                  </select>
                                )}
                              </span>
                              <span><strong>{concept.name}{concept.required_to_save ? <>{" "}<em aria-label="Required">*</em></> : ""}</strong>{concept.is_archived && <small>Archived</small>}</span>
                              {concept.is_archived && <span className="trade-archived-label">Archived</span>}
                            </label>;
                          })}
                        </div>
                      </details>
                    )}
                    {editorConceptCatalog.some((concept) => concept.is_archived) && (
                      <p className="trade-playbook-checklist-note">Archived Concepts are excluded from new-Trade adherence and cannot be newly selected. Existing historical tags may be retained or removed.</p>
                    )}
                  </section>

                  <details className="trade-editor-advanced" open={Boolean(draft.mae_price || draft.mfe_price || Number(draft.fees || 0) !== 0 || draft.mistake_tag)}>
                    <summary>Advanced</summary>
                    <div className="trade-editor-advanced-grid">
                      {([
                        ["mae_price", "MAE price"],
                        ["mfe_price", "MFE price"],
                        ["fees", "Fees + slippage"],
                      ] as const).map(([key, label]) => (
                        <label className="trade-field" key={key}>
                          <span>{label}</span>
                          <input inputMode="decimal" type="text" value={draft[key]} onChange={(e) => update(key, e.target.value)} />
                        </label>
                      ))}
                      <label className="trade-field">
                        <span>Mistake tag</span>
                        <select value={draft.mistake_tag} onChange={(e) => update("mistake_tag", e.target.value)}>
                          <option value="">Not set</option>
                          {mistakeTags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                        </select>
                      </label>
                    </div>
                  </details>

                </aside>
                <section className="trade-editor-evidence-column">
                  <fieldset className="trade-evidence trade-editor-evidence">
                    <legend>Evidence and notes</legend>
                    <div className="trade-evidence-mode" role="group" aria-label="Evidence layout">
                      <button type="button" className={evidenceMode === "page" ? "is-active" : ""} aria-pressed={evidenceMode === "page"} onClick={() => setEvidenceMode("page")}>Whole page</button>
                      <button type="button" className={evidenceMode === "timeframe" ? "is-active" : ""} aria-pressed={evidenceMode === "timeframe"} onClick={() => setEvidenceMode("timeframe")}>By timeframe</button>
                    </div>
                    {evidenceMode === "timeframe" && <div className="trade-evidence-tabs" role="tablist" aria-label="Evidence sections">
                      {["SUMMARY", ...evidenceFields.map(([key]) => key)].map((key) => {
                        const label = key === "SUMMARY" ? "Summary" : evidenceFields.find(([field]) => field === key)?.[1] ?? key;
                        return <button key={key} type="button" role="tab" aria-selected={activeEvidenceSection === key} className={activeEvidenceSection === key ? "is-active" : ""} onClick={() => setActiveEvidenceSection(key)}>{label}{(key === "SUMMARY" ? draft.notes : draft.evidence_links[key]) ? <span className="trade-evidence-tab-dot" aria-label="Has content" /> : null}</button>;
                      })}
                    </div>}
                    {evidenceMode === "page" ? <>
                      <div className="trade-evidence-summary">
                        <h3>Summary</h3>
                        <label className="trade-field"><span>Summary notes</span><textarea rows={5} value={draft.notes} onChange={(e) => update("notes", e.target.value)} /></label>
                      </div>
                      <div className="trade-evidence-context">
                        {evidenceFields.slice(0, 3).map(([key, label]) => <label className="trade-field" key={key}>
                          <span>{label}</span><input type="url" value={draft.evidence_links[key] ?? ""} onChange={(e) => updateEvidence(key, e.target.value)} placeholder="Paste chart link…" />
                        </label>)}
                      </div>
                      <div className="trade-evidence-entry-exit">
                        {evidenceFields.slice(3).map(([key, label]) => <label className="trade-field" key={key}>
                          <span>{label}</span><input type="url" value={draft.evidence_links[key] ?? ""} onChange={(e) => updateEvidence(key, e.target.value)} placeholder="Paste chart link…" />
                        </label>)}
                      </div>
                    </> : activeEvidenceSection === "SUMMARY" ? (
                      <div className="trade-evidence-focused">
                        <h3>Summary</h3>
                        <label className="trade-field"><span>Summary notes</span><textarea rows={8} value={draft.notes} onChange={(e) => update("notes", e.target.value)} /></label>
                      </div>
                    ) : (() => {
                      const [key, label] = evidenceFields.find(([field]) => field === activeEvidenceSection) ?? evidenceFields[0];
                      return <div className="trade-evidence-focused"><h3>{label}</h3><label className="trade-field"><span>{label} URL</span><input type="url" value={draft.evidence_links[key] ?? ""} onChange={(e) => updateEvidence(key, e.target.value)} placeholder="https://" /></label></div>;
                    })()}
                  </fieldset>
                </section>
              </div>

            </form>
          </section>
        </div>
      )}

      <section className="trade-card trade-library" aria-label="Trade records">
        {loading ? <p className="trade-state">Loading journal…</p> : loadError ? (
          <div className="trade-empty trade-load-error" role="alert"><strong>Journal could not be loaded.</strong><p>{loadError}</p><button className="trade-primary" type="button" onClick={retryLoad}>Retry</button></div>
        ) : trades.length === 0 ? (
          <div className="trade-empty"><strong>No trades yet</strong><p>Create a trade entry to begin. Incomplete entries are saved as drafts and are not automatically counted in statistics.</p><button className="trade-primary" type="button" onClick={startNew}>+ Add trade</button></div>
        ) : sortedTrades.length === 0 ? (
          <div className="trade-empty"><strong>No matching trades</strong><p>Change the filters or search to see more records.</p><button className="trade-secondary" type="button" onClick={() => { onFiltersChange({ playbook_id: "", from_date: "", to_date: "", phase: "", status: "" }); setSearch(""); }}>Clear filters</button></div>
        ) : (
          <div className="trade-records">
          <div className="trade-table-wrap" role="group" aria-label="Trade records table">
            <table className="trade-table"><thead><tr>
              <th aria-sort={sortKey === "date" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" className="trade-sort-button" onClick={() => toggleSort("date")}>Date{sortKey === "date" ? (sortDirection === "asc" ? " ↑" : " ↓") : ""}</button></th>
              <th aria-sort={sortKey === "symbol" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" className="trade-sort-button" onClick={() => toggleSort("symbol")}>Symbol{sortKey === "symbol" ? (sortDirection === "asc" ? " ↑" : " ↓") : ""}</button></th>
              <th>Side</th><th>Playbook</th><th className="is-number">Entry</th><th className="is-number">Exit</th>
              <th className="is-number" aria-sort={sortKey === "net_r" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" className="trade-sort-button" onClick={() => toggleSort("net_r")}>Net R{sortKey === "net_r" ? (sortDirection === "asc" ? " ↑" : " ↓") : ""}</button></th>
              <th className="is-number" aria-sort={sortKey === "net_pl" ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}><button type="button" className="trade-sort-button" onClick={() => toggleSort("net_pl")}>Net P/L{sortKey === "net_pl" ? (sortDirection === "asc" ? " ↑" : " ↓") : ""}</button></th>
              <th>Adherence</th><th>Issues</th><th>Notes</th><th>Status</th></tr></thead>
              <tbody>{sortedTrades.map((trade) => {
                const hasNotes = Boolean(trade.notes?.trim() || Object.values(trade.evidence_links).some(Boolean));
                const result = trade.calculation;
                const adherenceValue = trade.adherence?.rule_adherence;
                const missingCount = trade.draft.missing_required_fields.length;
                const missingDiagnostics = trade.diagnostics.exclusions.filter((item) => item.code.startsWith("missing_required_"));
                const otherExclusionCount = trade.diagnostics.exclusions.length - missingDiagnostics.length;
                const issueLabels = [
                  ...(missingCount ? [issueCountLabel(missingCount, "missing")] : []),
                  ...(otherExclusionCount ? [issueCountLabel(otherExclusionCount, "exclusion")] : []),
                  ...(trade.diagnostics.warnings.length ? [issueCountLabel(trade.diagnostics.warnings.length, "warning")] : []),
                  ...(trade.diagnostics.analysis_omissions.length ? [issueCountLabel(trade.diagnostics.analysis_omissions.length, "omission")] : []),
                ];
                const diagnosticGroups: Array<[string, TradeDiagnostic[]]> = [
                  ["Missing required fields", missingDiagnostics],
                  ["Other exclusions", trade.diagnostics.exclusions.filter((item) => !item.code.startsWith("missing_required_"))],
                  ["Warnings", trade.diagnostics.warnings],
                  ["Analysis omissions", trade.diagnostics.analysis_omissions],
                ];
                return <tr key={trade.id} tabIndex={0} onClick={(event) => openTrade(trade, event.currentTarget)} onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openTrade(trade, event.currentTarget); } }}>
                  <td>{formatJournalDate(trade.trade_date)}</td>
                  <td><button type="button" className="trade-table-open" onClick={(event) => { event.stopPropagation(); const row = event.currentTarget.closest("tr"); openTrade(trade, row ?? event.currentTarget); }} aria-label={"View Trade #" + trade.sequence}>{trade.symbol ?? "Unspecified"}</button></td>
                  <td>{trade.direction === "LONG" ? "Long" : trade.direction === "SHORT" ? "Short" : "—"}</td>
                  <td>{trade.playbook?.name ?? "—"}{trade.playbook?.is_archived ? " · Archived" : ""}</td>
                  <td className="is-number">{formatJournalPrice(trade.entry_price, trade.symbol)}</td>
                  <td className="is-number">{formatJournalPrice(trade.exit_price, trade.symbol)}</td>
                  <td className={`is-number ${result?.r_multiple == null ? "" : Number(result.r_multiple) >= 0 ? "trade-positive" : "trade-negative"}`}>{signedR(result?.r_multiple)}</td>
                  <td className={`is-number ${result?.net_pl == null ? "" : Number(result.net_pl) >= 0 ? "trade-positive" : "trade-negative"}`}>{signedDecimal(result?.net_pl)}</td>
                  <td>{adherenceValue == null ? "—" : <span className="trade-adherence-cell"><i style={{ "--adherence": Math.max(0, Math.min(100, Number(adherenceValue) * 100)) + "%" } as CSSProperties} /><b>{adherenceText(adherenceValue)}</b></span>}</td>
                  <td onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>{issueLabels.length === 0 ? "—" : <details className="trade-issue-details"><summary aria-label={`Show issues for Trade #${trade.sequence}: ${issueLabels.join(", ")}`}>{issueLabels[0]}{issueLabels.length > 1 && <span className="trade-issue-more">+{issueLabels.length - 1}</span>}</summary><div><ul>{diagnosticGroups.flatMap(([group, items]) => items.map((item) => ({ group, item }))).map(({ group, item }) => <li key={item.code}><strong>{group} · {item.field ?? "Record"}</strong><span>{item.message}</span></li>)}</ul></div></details>}</td>
                  <td>{hasNotes ? <svg className="trade-note-icon" viewBox="0 0 16 16" width="16" height="16" role="img" aria-label="Notes or evidence available"><path d="M3 2h7l3 3v9H3zM10 2v3h3M5.5 8h5M5.5 10.5h5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" /></svg> : <span aria-label="No notes or evidence">—</span>}</td>
                  <td><span className={trade.status === "MISSED" ? "trade-status missed" : trade.draft.is_incomplete ? "trade-status draft" : "trade-status"}>{trade.status === "MISSED" ? "Missed" : trade.draft.is_incomplete ? "Draft" : "Taken"}</span>{trade.draft.is_incomplete && <button type="button" className="trade-continue-draft" aria-label="Continue draft" onClick={(event) => { event.stopPropagation(); setEditTrigger(event.currentTarget); editTrade(trade); }}>Continue</button>}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <div className="trade-mobile-cards" aria-label="Trade cards">
            {sortedTrades.map((trade) => (
              <article key={trade.id} className="trade-mobile-card" role="button" tabIndex={0}
                aria-label={"Open " + (trade.symbol ?? "trade") + " " + (trade.direction === "LONG" ? "Long" : trade.direction === "SHORT" ? "Short" : "") + " trade"}
                onClick={(event) => openTrade(trade, event.currentTarget)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openTrade(trade, event.currentTarget); } }}>
                <header><strong>{trade.symbol ?? "Unspecified"}</strong><span className={trade.status === "MISSED" ? "trade-status missed" : trade.draft.is_incomplete ? "trade-status draft" : "trade-status"}>{trade.status === "MISSED" ? "Missed" : trade.draft.is_incomplete ? "Draft" : "Taken"}</span></header>
                <div><span>Side</span><strong>{trade.direction === "LONG" ? "Long" : trade.direction === "SHORT" ? "Short" : "—"}</strong></div>
                <div><span>Date</span><strong>{formatJournalDate(trade.trade_date)}</strong></div>
                <div><span>Net R</span><strong>{trade.calculation?.r_multiple == null ? "—" : formatJournalDecimal(trade.calculation.r_multiple) + "R"}</strong></div>
              </article>
            ))}
          </div>
          </div>
        )}
        <p className="trade-list-note">Drafts are incomplete. Archived items remain in past records.</p>
      </section>
    </div>
  );
}
