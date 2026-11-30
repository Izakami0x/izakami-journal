import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";

type ConceptRole = "REQUIRED" | "ANY_OF" | "TAG" | "VETO";

interface Concept {
  id: string;
  name: string;
  role: ConceptRole;
  display_order: number;
  is_archived: boolean;
  input_type: "CHECKBOX" | "NUMBER" | "TEXT" | "DROPDOWN";
  required_to_save: boolean;
  options: string[];
}

interface Playbook {
  id: string;
  name: string;
  thesis: string;
  instruments_timeframes: string;
  entry_trigger: string;
  stop_loss_rule: string;
  target_exit_rule: string;
  written_rules: string;
  invalidation: string;
  display_order: number;
  is_archived: boolean;
  selected_concept_ids: string[];
  concept_rules?: PlaybookConceptRule[];
}

type PlaybookConceptRule = { concept_id: string; used: boolean; role: ConceptRole; required_to_save: boolean };
type PlaybookDraft = Omit<Playbook, "id" | "display_order" | "is_archived" | "concept_rules"> & { concept_rules: PlaybookConceptRule[] };

function containDialogTabFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab") return;
  const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )).filter((element) => element.getAttribute("aria-hidden") !== "true" && element.getAttribute("tabindex") !== "-1" && element.closest("[hidden]") === null);
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !event.currentTarget.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !event.currentTarget.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

interface PlaybookRulePerformance { concept_id:string; name:string; role:ConceptRole; is_archived:boolean; required_to_save:boolean; used:boolean; trades:number; follow_rate:string|null; net_r:string|null; profit_factor:string|null; win_rate:string|null; flag:string|null; }
interface PlaybookPerformance { playbook:{id:string;name:string;thesis:string;is_archived:boolean}; eligible_trade_count:number; performance:{trades:number;win_rate:string|null;net_pl:string|null;net_r:string|null;average_r:string|null;profit_factor:string|null;average_adherence:string|null;verdict:string;t_stat:string|null}; concepts:PlaybookRulePerformance[]; }

const roleOptions: { value: ConceptRole; label: string; meaning: string }[] = [
  { value: "REQUIRED", label: "Required", meaning: "Every selected Required concept must be present." },
  { value: "ANY_OF", label: "Any of", meaning: "At least one selected member of this group must be present." },
  { value: "VETO", label: "Veto", meaning: "If present, the plan is not followed." },
  { value: "TAG", label: "Tag", meaning: "Descriptive only; no adherence penalty." },
];

const emptyPlaybook: PlaybookDraft = {
  name: "",
  thesis: "",
  instruments_timeframes: "",
  entry_trigger: "",
  stop_loss_rule: "",
  target_exit_rule: "",
  written_rules: "",
  invalidation: "",
  selected_concept_ids: [],
  concept_rules: [],
};

async function responseError(response: Response): Promise<string> {
  try {
    const body: { detail?: unknown } = await response.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail.map((item) => {
        if (typeof item === "object" && item !== null && "msg" in item) {
          const location = "loc" in item && Array.isArray(item.loc)
            ? item.loc.filter((part: unknown): part is string | number => (typeof part === "string" || typeof part === "number") && part !== "body").join(".")
            : "";
          return location ? `${location}: ${String(item.msg)}` : String(item.msg);
        }
        return "Invalid catalog value";
      }).join("; ");
    }
  } catch {
    // Use the status-based fallback below.
  }
  return `Request failed (${response.status}). Please try again.`;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(await responseError(response));
  return (await response.json()) as T;
}

function formatMetric(value:string|null):string { if(value===null)return "–"; if(value==="no losses"||value==="–")return value; const n=Number(value); return Number.isFinite(n)?n.toFixed(2):value; }
function formatPercent(value:string|null):string { if(value===null)return "–"; const n=Number(value); return Number.isFinite(n)?`${(n*100).toFixed(1)}%`:"–"; }

export default function PlaybooksPage() {
  const [tab, setTab] = useState<"concepts" | "playbooks">("concepts");
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<string | null>(null);
  const [performanceSnapshot, setPerformanceSnapshot] = useState<{
    playbook: Playbook;
    data: PlaybookPerformance;
  } | null>(null);
  const [performanceLoadErrorFor, setPerformanceLoadErrorFor] = useState<Playbook | null>(null);
  const [showPlaybookEditor, setShowPlaybookEditor] = useState(false);
  const [playbookViewMode, setPlaybookViewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conceptSearch, setConceptSearch] = useState("");
  const [playbookSearch, setPlaybookSearch] = useState("");
  const [showArchivedConcepts, setShowArchivedConcepts] = useState(false);
  const [showArchivedPlaybooks, setShowArchivedPlaybooks] = useState(false);
  const [editingConceptId, setEditingConceptId] = useState<string | null>(null);
  const [showConceptEditor, setShowConceptEditor] = useState(false);
  const [conceptName, setConceptName] = useState("");
  const [conceptInputType, setConceptInputType] = useState<"CHECKBOX" | "NUMBER" | "TEXT" | "DROPDOWN">("CHECKBOX");
  const [managingOptionsConceptId, setManagingOptionsConceptId] = useState<string | null>(null);
  const [optionsDraftText, setOptionsDraftText] = useState("");
  const [showConceptPicker, setShowConceptPicker] = useState(false);
  const [conceptPickerSelection, setConceptPickerSelection] = useState<string[]>([]);
  const [editingPlaybookId, setEditingPlaybookId] = useState<string | null>(null);
  const [playbookDraft, setPlaybookDraft] = useState<PlaybookDraft>(emptyPlaybook);
  const [playbookEditorTab, setPlaybookEditorTab] = useState<"details" | "rules">("details");
  const [playbookConceptSearch, setPlaybookConceptSearch] = useState("");
  const [showUnusedPlaybookConcepts, setShowUnusedPlaybookConcepts] = useState(false);
  const [playbookRuleGroups, setPlaybookRuleGroups] = useState<Record<string, string>>({});
  const [playbookInitialDraft, setPlaybookInitialDraft] = useState(JSON.stringify(emptyPlaybook));
  const playbookNameFieldRef = useRef<HTMLInputElement>(null);
  const pendingPlaybookFocusRef = useRef<string | null>(null);
  const conceptNameInputRef = useRef<HTMLInputElement>(null);
  const conceptSearchInputRef = useRef<HTMLInputElement>(null);
  const playbookSearchInputRef = useRef<HTMLInputElement>(null);
  const conceptEditTriggerRef = useRef<HTMLButtonElement | null>(null);
  const playbookEditTriggerRef = useRef<HTMLButtonElement | null>(null);
  const performanceEditTriggerRef = useRef<HTMLButtonElement | null>(null);
  const restoreConceptFocusRef = useRef(false);
  const restorePlaybookFocusRef = useRef(false);
  const playbookDirty = JSON.stringify(playbookDraft) !== playbookInitialDraft;
  const usedPlaybookConceptCount = playbookDraft.concept_rules.filter((rule) => rule.used).length;
  const selectedPlaybook = playbooks.find((item) => item.id === selectedPlaybookId);
  const playbookPerformance = performanceSnapshot !== null
    && performanceSnapshot.playbook === selectedPlaybook
    ? performanceSnapshot.data
    : null;
  const performanceLoading = selectedPlaybook !== undefined
    && playbookPerformance === null
    && performanceLoadErrorFor !== selectedPlaybook;

  useEffect(() => {
    if (showConceptEditor) {
      conceptNameInputRef.current?.focus();
      return;
    }
    if (restoreConceptFocusRef.current) {
      restoreConceptFocusRef.current = false;
      const trigger = conceptEditTriggerRef.current;
      if (trigger?.isConnected) trigger.focus();
      else conceptSearchInputRef.current?.focus();
    }
  }, [showConceptEditor, editingConceptId]);

  useEffect(() => {
    if (showPlaybookEditor) {
      playbookNameFieldRef.current?.focus();
      return;
    }
    if (restorePlaybookFocusRef.current) {
      restorePlaybookFocusRef.current = false;
      const trigger = playbookEditTriggerRef.current;
      if (trigger?.isConnected) trigger.focus();
      else playbookSearchInputRef.current?.focus();
    }
  }, [editingPlaybookId, showPlaybookEditor]);

  useEffect(() => {
    const fieldName = pendingPlaybookFocusRef.current;
    if (!showPlaybookEditor || fieldName === null) return;
    const field = document.querySelector<HTMLElement>('.playbook-definition-modal [name="' + fieldName + '"]');
    if (field && field.closest("[hidden]") === null) {
      field.focus();
      pendingPlaybookFocusRef.current = null;
    }
  }, [error, playbookEditorTab, showPlaybookEditor]);

  function handleCatalogTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const nextTab = event.key === "ArrowRight" || event.key === "ArrowDown"
      ? (tab === "concepts" ? "playbooks" : "concepts")
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? (tab === "playbooks" ? "concepts" : "playbooks")
        : event.key === "Home"
          ? "concepts"
          : event.key === "End"
            ? "playbooks"
            : null;

    if (nextTab === null) return;
    event.preventDefault();
    setTab(nextTab);
    document.getElementById(
      nextTab === "concepts" ? "concept-library-tab" : "playbook-library-tab",
    )?.focus();
  }

  async function loadCatalog() {
    const [nextConcepts, nextPlaybooks] = await Promise.all([
      requestJson<Concept[]>("/api/concepts"),
      requestJson<Playbook[]>("/api/playbooks"),
    ]);
    setConcepts(nextConcepts);
    setPlaybooks(nextPlaybooks);
    setSelectedPlaybookId((current) => current && nextPlaybooks.some((item) => item.id === current) ? current : null);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson<Concept[]>("/api/concepts"),
      requestJson<Playbook[]>("/api/playbooks"),
    ]).then(([nextConcepts, nextPlaybooks]) => {
      if (!active) return;
      setConcepts(nextConcepts);
      setPlaybooks(nextPlaybooks);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Catalog could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (selectedPlaybookId === null || selectedPlaybook === undefined) return;
    let active = true;
    requestJson<PlaybookPerformance>(`/api/playbooks/${selectedPlaybookId}/performance`)
      .then((result) => {
        if (!active) return;
        setPerformanceSnapshot({ playbook: selectedPlaybook, data: result });
        setPerformanceLoadErrorFor(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setPerformanceLoadErrorFor(selectedPlaybook);
        setError(reason instanceof Error ? reason.message : "Playbook performance could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [selectedPlaybookId, playbooks, selectedPlaybook]);

  const filteredConcepts = useMemo(() => {
    const query = conceptSearch.trim().toLocaleLowerCase();
    return concepts.filter((item) => !item.is_archived &&
      (!query || item.name.toLocaleLowerCase().includes(query) || item.id.toLocaleLowerCase().includes(query)),
    );
  }, [conceptSearch, concepts]);

  const filteredArchivedConcepts = useMemo(() => {
    const query = conceptSearch.trim().toLocaleLowerCase();
    return concepts.filter((item) => item.is_archived &&
      (!query || item.name.toLocaleLowerCase().includes(query) || item.id.toLocaleLowerCase().includes(query)),
    );
  }, [conceptSearch, concepts]);

  const filteredPlaybooks = useMemo(() => {
    const query = playbookSearch.trim().toLocaleLowerCase();
    return playbooks.filter((item) => !item.is_archived &&
      (!query || item.name.toLocaleLowerCase().includes(query) || item.id.toLocaleLowerCase().includes(query)),
    );
  }, [playbookSearch, playbooks]);

  const filteredArchivedPlaybooks = useMemo(() => {
    const query = playbookSearch.trim().toLocaleLowerCase();
    return playbooks.filter((item) => item.is_archived &&
      (!query || item.name.toLocaleLowerCase().includes(query) || item.id.toLocaleLowerCase().includes(query)),
    );
  }, [playbookSearch, playbooks]);

  function resetConceptEditor() {
    setEditingConceptId(null);
    setConceptName("");
    setConceptInputType("CHECKBOX");
    setShowConceptEditor(false);
  }

  function newConcept() {
    setEditingConceptId(null);
    setConceptName("");
    setConceptInputType("CHECKBOX");
    setShowConceptEditor(true);
    setError("");
    setNotice("");
  }

  function cancelConceptEdit() {
    restoreConceptFocusRef.current = true;
    resetConceptEditor();
  }

  function editConcept(item: Concept, trigger: HTMLButtonElement) {
    conceptEditTriggerRef.current = trigger;
    setEditingConceptId(item.id);
    setConceptName(item.name);
    setConceptInputType(item.input_type ?? "CHECKBOX");
    setShowConceptEditor(true);
    setError("");
    setNotice("");
  }

  async function saveConcept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const editing = editingConceptId !== null;
      await requestJson<Concept>(
        editing ? `/api/concepts/${editingConceptId}` : "/api/concepts",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: conceptName,
            input_type: conceptInputType,
          }),
        },
      );
      await loadCatalog();
      restoreConceptFocusRef.current = true;
      resetConceptEditor();
      setNotice(editing ? "Concept updated." : "Concept created.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Concept could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function manageConceptOptions(item: Concept) {
    setManagingOptionsConceptId(item.id);
    setOptionsDraftText((item.options ?? []).join("\n"));
    setError("");
    setNotice("");
  }

  async function saveConceptOptions(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!managingOptionsConceptId) return;
    const options = optionsDraftText.split("\n").map((item) => item.trim()).filter(Boolean);
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await requestJson<Concept>(`/api/concepts/${managingOptionsConceptId}/options`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ options }),
      });
      await loadCatalog();
      setManagingOptionsConceptId(null);
      setOptionsDraftText("");
      setNotice("Dropdown options saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Dropdown options could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function moveConcept(id: string, offset: -1 | 1) {
    const index = concepts.findIndex((item) => item.id === id);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= concepts.length) return;
    const reordered = [...concepts];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await requestJson<Concept[]>("/api/concepts/order", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ordered_ids: reordered.map((item) => item.id) }),
      });
      setConcepts(saved);
      setNotice("Concept order saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Concept order could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleConceptArchive(item: Concept) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await requestJson<Concept>(`/api/concepts/${item.id}/${item.is_archived ? "restore" : "archive"}`, {
        method: "POST",
      });
      await loadCatalog();
      setNotice(item.is_archived ? "Concept restored to active use." : "Concept archived; existing references were preserved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Concept archive state could not be changed.");
    } finally {
      setSaving(false);
    }
  }

  function resetPlaybookEditor() {
    setEditingPlaybookId(null);
    setPlaybookDraft(emptyPlaybook);
    setPlaybookViewMode(false);
    setShowPlaybookEditor(false);
  }

  function cancelPlaybookEdit(force = false) {
    if (!force && playbookDirty && !window.confirm("Discard unsaved Playbook changes?")) return;
    restorePlaybookFocusRef.current = true;
    resetPlaybookEditor();
  }

  function handlePlaybookTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const next = event.key === "ArrowRight" || event.key === "ArrowDown"
      ? (playbookEditorTab === "details" ? "rules" : "details")
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? (playbookEditorTab === "rules" ? "details" : "rules")
        : event.key === "Home" ? "details" : event.key === "End" ? "rules" : null;
    if (next === null) return;
    event.preventDefault();
    setPlaybookEditorTab(next);
    document.getElementById(next === "details" ? "pb-details-tab" : "pb-rules-tab")?.focus();
  }

  function closePlaybookEditorFromBackdrop(event: ReactMouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) cancelPlaybookEdit();
  }

  function handlePlaybookInvalid(event: FormEvent<HTMLFormElement>) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    setPlaybookEditorTab(target.closest(".pb-rules-panel") ? "rules" : "details");
    window.requestAnimationFrame(() => target.focus());
  }

  function buildPlaybookRules(item?: Playbook): PlaybookConceptRule[] {
    const existing = new Map((item?.concept_rules ?? []).map((rule) => [rule.concept_id, rule]));
    return concepts.map((concept) => existing.get(concept.id) ?? ({
      concept_id: concept.id,
      used: item?.selected_concept_ids.includes(concept.id) ?? false,
      role: "TAG",
      required_to_save: false,
    }));
  }

  function snapshotPlaybookRuleGroups(rules: PlaybookConceptRule[]) {
    setPlaybookRuleGroups(Object.fromEntries(rules.map((rule) => [rule.concept_id, rule.used ? rule.role : "NOT_USED"])));
    setShowUnusedPlaybookConcepts(false);
  }

  function newPlaybook() {
    setEditingPlaybookId(null);
    setPlaybookViewMode(false);
    const draft = { ...emptyPlaybook, concept_rules: buildPlaybookRules() };
    setPlaybookDraft(draft);
    setPlaybookInitialDraft(JSON.stringify(draft));
    snapshotPlaybookRuleGroups(draft.concept_rules);
    setPlaybookEditorTab("details");
    setPlaybookConceptSearch("");
    setShowPlaybookEditor(true);
    setTab("playbooks");
    setError("");
    setNotice("");
  }

  function editPlaybook(item: Playbook, trigger: HTMLButtonElement) {
    playbookEditTriggerRef.current = trigger;
    setPlaybookViewMode(false);
    setShowPlaybookEditor(true);
    setEditingPlaybookId(item.id);
    const draft: PlaybookDraft = {
      name: item.name, thesis: item.thesis, instruments_timeframes: item.instruments_timeframes,
      entry_trigger: item.entry_trigger, stop_loss_rule: item.stop_loss_rule, target_exit_rule: item.target_exit_rule,
      written_rules: item.written_rules, invalidation: item.invalidation,
      selected_concept_ids: [...item.selected_concept_ids], concept_rules: buildPlaybookRules(item),
    };
    setPlaybookDraft(draft);
    setPlaybookInitialDraft(JSON.stringify(draft));
    snapshotPlaybookRuleGroups(draft.concept_rules);
    setPlaybookEditorTab("details");
    setPlaybookConceptSearch("");
    setError("");
    setNotice("");
  }

  function viewPlaybook(item: Playbook, trigger: HTMLButtonElement) {
    playbookEditTriggerRef.current = trigger;
    setPlaybookViewMode(true);
    setShowPlaybookEditor(true);
    setEditingPlaybookId(item.id);
    const draft: PlaybookDraft = {
      name: item.name, thesis: item.thesis, instruments_timeframes: item.instruments_timeframes,
      entry_trigger: item.entry_trigger, stop_loss_rule: item.stop_loss_rule, target_exit_rule: item.target_exit_rule,
      written_rules: item.written_rules, invalidation: item.invalidation,
      selected_concept_ids: [...item.selected_concept_ids], concept_rules: buildPlaybookRules(item),
    };
    setPlaybookDraft(draft);
    setPlaybookInitialDraft(JSON.stringify(draft));
    snapshotPlaybookRuleGroups(draft.concept_rules);
    setPlaybookEditorTab("details");
    setPlaybookConceptSearch("");
    setError("");
    setNotice("");
  }

  function updatePlaybookField<K extends keyof PlaybookDraft>(key: K, value: PlaybookDraft[K]) {
    setPlaybookDraft((current) => ({ ...current, [key]: value }));
  }

  function updatePlaybookRule(conceptId: string, changes: Partial<Omit<PlaybookConceptRule, "concept_id">>) {
    setPlaybookDraft((current) => {
      const rules = current.concept_rules.map((rule) =>
        rule.concept_id === conceptId ? { ...rule, ...changes } : rule,
      );
      return {
        ...current,
        concept_rules: rules,
        selected_concept_ids: rules.filter((rule) => rule.used).map((rule) => rule.concept_id),
      };
    });
    if (changes.used === false) {
      setPlaybookRuleGroups((current) => ({ ...current, [conceptId]: "NOT_USED" }));
      setShowUnusedPlaybookConcepts(true);
    } else if (changes.used === true && changes.role) {
      setPlaybookRuleGroups((current) => ({ ...current, [conceptId]: changes.role as ConceptRole }));
    } else if (changes.role) {
      setPlaybookRuleGroups((current) => ({ ...current, [conceptId]: changes.role as ConceptRole }));
    }
  }

  function requestPlaybookEdit() {
    if (!playbookViewMode) return;
    if (!window.confirm("Do you want to edit the actual Playbook?")) return;
    const selected = playbooks.find((item) => item.id === editingPlaybookId);
    if (selected && playbookEditTriggerRef.current) {
      editPlaybook(selected, playbookEditTriggerRef.current);
    }
  }

  function handleReadOnlyEditAttempt(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete") {
      requestPlaybookEdit();
    }
  }

  function requestPerformanceEdit(selected: Playbook) {
    if (!window.confirm("Do you want to edit the actual Playbook?")) return;
    if (performanceEditTriggerRef.current) {
      editPlaybook(selected, performanceEditTriggerRef.current);
    }
  }

  async function savePlaybook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const editing = editingPlaybookId !== null;
      const saved = await requestJson<Playbook>(
        editing ? `/api/playbooks/${editingPlaybookId}` : "/api/playbooks",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...playbookDraft,
            selected_concept_ids: playbookDraft.concept_rules.filter((rule) => rule.used).map((rule) => rule.concept_id),
          }),
        },
      );
      setSelectedPlaybookId(editing ? saved.id : null);
      await loadCatalog();
      restorePlaybookFocusRef.current = true;
      resetPlaybookEditor();
      setNotice(editing ? "Playbook updated." : "Playbook created.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Playbook could not be saved.");
      const message = reason instanceof Error ? reason.message.toLocaleLowerCase() : "";
      const firstErrorLocation = message.match(/(?:^|;\s*)(?:body\.)?([a-z_]+)/)?.[1] ?? "";
      const ruleError = firstErrorLocation
        ? /concept_rules|concept_id|role|required_to_save|used/.test(firstErrorLocation)
        : /concept_rules|concept_id|role|required_to_save|used/.test(message);
      const detailFieldNames = ["name", "thesis", "instruments_timeframes", "entry_trigger", "stop_loss_rule", "target_exit_rule", "invalidation", "written_rules"];
      const firstDetailField = detailFieldNames.includes(firstErrorLocation)
        ? firstErrorLocation
        : detailFieldNames.find((field) => message.includes(field));
      setPlaybookEditorTab(ruleError ? "rules" : "details");
      if (!ruleError) pendingPlaybookFocusRef.current = firstDetailField ?? "name";
      window.requestAnimationFrame(() => {
        if (ruleError) {
          const ruleIndex = Number(message.match(/concept_rules\.(\d+)/)?.[1]);
          const ruleId = Number.isInteger(ruleIndex) ? playbookDraft.concept_rules[ruleIndex]?.concept_id : undefined;
          const ruleField = message.match(/concept_rules\.\d+\.([a-z_]+)/)?.[1];
          const ruleRow = ruleId
            ? Array.from(document.querySelectorAll<HTMLElement>(".pb-row")).find((row) => row.dataset.conceptId === ruleId)
            : undefined;
          const ruleControl = ruleField === "required_to_save" ? 'input[type="checkbox"]' : "select";
          (ruleRow?.querySelector<HTMLElement>(ruleControl)
            ?? document.querySelector<HTMLElement>(".pb-rules-panel .pb-row select, .pb-rules-panel .pb-row input"))?.focus();
        }
      });
    } finally {
      setSaving(false);
    }
  }

  async function movePlaybook(id: string, offset: -1 | 1) {
    const index = playbooks.findIndex((item) => item.id === id);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= playbooks.length) return;
    const reordered = [...playbooks];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const allPlaybooks = await requestJson<Playbook[]>("/api/playbooks");
      const activeSlots = allPlaybooks.map((item, slot) => item.is_archived ? -1 : slot).filter((slot) => slot >= 0);
      const completeOrder = [...allPlaybooks];
      activeSlots.forEach((slot, activeIndex) => { completeOrder[slot] = reordered[activeIndex]; });
      await requestJson<Playbook[]>("/api/playbooks/order", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ordered_ids: completeOrder.map((item) => item.id) }) });
      await loadCatalog();
      setNotice("Playbook order saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Playbook order could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePlaybookArchive(item: Playbook) {
    const action = item.is_archived ? "restore" : "archive";
    if (!item.is_archived) {
      const discardsEdits = playbookDirty && editingPlaybookId === item.id;
      const confirmation = discardsEdits
        ? "Archive this Playbook and discard its unsaved changes? Historical Trade references will be preserved."
        : "Archive this Playbook? Historical Trade references will be preserved.";
      if (!window.confirm(confirmation)) return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await requestJson<Playbook>(`/api/playbooks/${item.id}/${action}`, { method: "POST" });
      if (!item.is_archived && selectedPlaybookId === item.id) setSelectedPlaybookId(null);
      if (!item.is_archived && editingPlaybookId === item.id) {
        restorePlaybookFocusRef.current = true;
        resetPlaybookEditor();
      }
      await loadCatalog();
      setNotice(item.is_archived
        ? "Playbook restored to active use."
        : "Playbook archived and removed from the active UI; historical references were preserved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Playbook archive state could not be changed.");
    } finally {
      setSaving(false);
    }
  }

  async function addSelectedConcepts() {
    const selected = playbooks.find((item) => item.id === selectedPlaybookId);
    if (!selected || conceptPickerSelection.length === 0) return;
    const selectedConceptIds = [...new Set([...selected.selected_concept_ids, ...conceptPickerSelection])];
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await requestJson<Playbook>(`/api/playbooks/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected_concept_ids: selectedConceptIds }),
      });
      setShowConceptPicker(false);
      setConceptPickerSelection([]);
      await loadCatalog();
      setNotice("Concepts added to this Playbook.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Concepts could not be added.");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!showConceptEditor && !showPlaybookEditor && !showConceptPicker && !managingOptionsConceptId) return;
    function closeOnEscape(event: Event) {
      if ((event as { key?: string }).key !== "Escape") return;
      if (showConceptPicker) {
        setShowConceptPicker(false);
        return;
      }
      if (managingOptionsConceptId) {
        setManagingOptionsConceptId(null);
        return;
      }
      if (showConceptEditor) {
        restoreConceptFocusRef.current = true;
        setEditingConceptId(null);
        setConceptName("");
        setConceptInputType("CHECKBOX");
        setShowConceptEditor(false);
        return;
      }
      if (playbookDirty && !window.confirm("Discard unsaved Playbook changes?")) return;
      restorePlaybookFocusRef.current = true;
      setEditingPlaybookId(null);
      setPlaybookDraft(emptyPlaybook);
      setPlaybookViewMode(false);
      setShowPlaybookEditor(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [showConceptEditor, showPlaybookEditor, showConceptPicker, managingOptionsConceptId, playbookDirty]);

  if (loading) return <div className="catalog-state" role="status">Loading Concepts and Playbooks…</div>;

  if (error && concepts.length === 0 && playbooks.length === 0) {
    return <div className="catalog-state catalog-error" role="alert">{error}</div>;
  }

  return (
    <div className="catalog-page">
      <div className="catalog-toolbar">
        <div>
          <span className="catalog-eyebrow">CONFIGURATION LIBRARY</span>
          
        </div>
        <div className="catalog-counts">
          <span><strong>{concepts.length}</strong> CONCEPTS</span>
          <span><strong>{playbooks.length}</strong> PLAYBOOKS</span>
        </div>
      </div>

      <div className="catalog-tabs" role="tablist" aria-label="Catalog management">
        <button type="button" role="tab" id="concept-library-tab" aria-controls="concept-library-panel" aria-selected={tab === "concepts"}
          tabIndex={tab === "concepts" ? 0 : -1} onKeyDown={handleCatalogTabKeyDown}
          className={tab === "concepts" ? "catalog-tab active" : "catalog-tab"}
          onClick={() => setTab("concepts")}>CONCEPT LIBRARY <span>{concepts.length}</span></button>
        <button type="button" role="tab" id="playbook-library-tab" aria-controls="playbook-library-panel" aria-selected={tab === "playbooks"}
          tabIndex={tab === "playbooks" ? 0 : -1} onKeyDown={handleCatalogTabKeyDown}
          className={tab === "playbooks" ? "catalog-tab active" : "catalog-tab"}
          onClick={() => setTab("playbooks")}>PLAYBOOK LIBRARY <span>{playbooks.length}</span></button>
      </div>

      {error && <div className="catalog-feedback catalog-feedback-error" role="alert">{error}</div>}
      {notice && <div className="catalog-feedback" role="status">{notice}</div>}

      <div className="catalog-layout" role="tabpanel" id="concept-library-panel" aria-labelledby="concept-library-tab" hidden={tab !== "concepts"}>
          {showConceptEditor && <div className="catalog-modal-backdrop">
          <section className="catalog-card catalog-editor catalog-modal" role="dialog" aria-modal="true" aria-labelledby="concept-editor-title" onKeyDown={containDialogTabFocus}>
            <button className="catalog-modal-close" type="button" aria-label="Close Concept Definition" onClick={cancelConceptEdit}>×</button>
            <div className="catalog-card-heading">
              <span>CONCEPT DEFINITION</span>
              <h2 id="concept-editor-title">{editingConceptId ? "Edit concept" : "New concept"}</h2>
              <p>Define the name and the type of value recorded for this Concept.</p>
            </div>
            <form onSubmit={saveConcept}>
              <label className="catalog-field">
                <span>Name</span>
                <input ref={conceptNameInputRef} required value={conceptName} onChange={(event) => setConceptName(event.target.value)}
                  placeholder="e.g. Liquidity sweep" />
              </label>
              <label className="catalog-field">
                <span>Input type</span>
                <select value={conceptInputType} onChange={(event) => setConceptInputType(event.target.value as "CHECKBOX" | "NUMBER" | "TEXT" | "DROPDOWN")}>
                  <option value="CHECKBOX">Checkbox</option>
                  <option value="NUMBER">Number</option>
                  <option value="DROPDOWN">Dropdown</option>
                  <option value="TEXT">Text Input</option>
                </select>
              </label>
              <div className="catalog-form-actions">
                <button className="catalog-primary" type="submit" disabled={saving || !conceptName.trim()}>
                  {saving ? "SAVING…" : editingConceptId ? "SAVE CONCEPT" : "CREATE CONCEPT"}
                </button>
                {editingConceptId && <button className="catalog-secondary" type="button"
                  onClick={cancelConceptEdit}>CANCEL</button>}
              </div>
            </form>
          </section>
          </div>}

          {managingOptionsConceptId && (
            <div className="catalog-modal-backdrop">
              <section className="catalog-card catalog-editor catalog-modal" role="dialog" aria-modal="true" aria-labelledby="concept-options-title" onKeyDown={containDialogTabFocus}>
                <button className="catalog-modal-close" type="button" aria-label="Close Dropdown options" onClick={() => setManagingOptionsConceptId(null)}>×</button>
                <div className="catalog-card-heading">
                  <span>CONCEPT INPUT</span>
                  <h2 id="concept-options-title">Manage Dropdown options</h2>
                  <p>{concepts.find((item) => item.id === managingOptionsConceptId)?.name ?? "Concept"} · one option per line</p>
                </div>
                <form onSubmit={saveConceptOptions}>
                  <label className="catalog-field">
                    <span>Options</span>
                    <textarea rows={7} autoFocus value={optionsDraftText} onChange={(event) => setOptionsDraftText(event.target.value)} placeholder={"London\nNew York\nAsia"} />
                  </label>
                  <div className="catalog-form-actions">
                    <button className="catalog-primary" type="submit" disabled={saving || !optionsDraftText.split("\n").some((item) => item.trim())}>SAVE OPTIONS</button>
                    <button className="catalog-secondary" type="button" onClick={() => setManagingOptionsConceptId(null)}>CANCEL</button>
                  </div>
                </form>
              </section>
            </div>
          )}

          <section className="catalog-card catalog-library" aria-labelledby="concept-list-title">
            <div className="catalog-list-heading">
              <div><span>CONCEPT DEFINITIONS</span><h2 id="concept-list-title">All concepts</h2></div>
              <div className="catalog-list-actions">
                <button type="button" className="catalog-secondary catalog-archive-toggle" aria-expanded={showArchivedConcepts} onClick={() => setShowArchivedConcepts((value) => !value)}>{showArchivedConcepts ? "HIDE ARCHIVED" : `SHOW ARCHIVED (${filteredArchivedConcepts.length})`}</button>
                <button type="button" className="catalog-primary" onClick={newConcept} disabled={saving}>+ NEW CONCEPT</button>
                <label className="catalog-search">
                <span className="sr-only">Search concepts</span>
                <input ref={conceptSearchInputRef} aria-label="Search concepts" placeholder="Search concepts…" value={conceptSearch}
                  onChange={(event) => setConceptSearch(event.target.value)} />
                </label>
              </div>
            </div>
            <div className="catalog-entity-list">
              {filteredConcepts.map((item) => {
                const index = concepts.findIndex((concept) => concept.id === item.id);
                return (
                  <article className={item.is_archived ? "catalog-entity archived" : "catalog-entity"} key={item.id}>
                    <div className="catalog-entity-order">
                      <button type="button" aria-label={`Move ${item.name} up`} disabled={saving || index === 0}
                        onClick={() => moveConcept(item.id, -1)}>↑</button>
                      <button type="button" aria-label={`Move ${item.name} down`} disabled={saving || index === concepts.length - 1}
                        onClick={() => moveConcept(item.id, 1)}>↓</button>
                    </div>
                    <div className="catalog-entity-main">
                      <div className="catalog-entity-title">
                        <strong>{item.name}</strong>
                        {item.is_archived && <span className="catalog-archived-label">ARCHIVED</span>}
                      </div>
                      <div className="catalog-entity-meta"><span>{(item.input_type ?? "CHECKBOX").toLowerCase()}</span>{item.input_type === "DROPDOWN" && <span>{(item.options ?? []).length} options</span>}</div>
                    </div>
                    <div className="catalog-entity-actions">
                      <button type="button" aria-label={"Edit " + item.name} onClick={(event) => editConcept(item, event.currentTarget)} disabled={saving}>EDIT</button>
                      {item.input_type === "DROPDOWN" && <button type="button" aria-label={"Manage options for " + item.name} onClick={() => manageConceptOptions(item)} disabled={saving}>OPTIONS</button>}
                      <button type="button" aria-label={(item.is_archived ? "Restore " : "Archive ") + item.name} onClick={() => toggleConceptArchive(item)} disabled={saving}>
                        {item.is_archived ? "RESTORE" : "ARCHIVE"}
                      </button>
                    </div>
                  </article>
                );
              })}
              {filteredConcepts.length === 0 && <p className="catalog-empty">No active concepts match this search.</p>}
            </div>
            {showArchivedConcepts && <section className="catalog-archived-section" aria-label="Archived concepts">
              <div className="catalog-archived-heading"><h3>Archived concepts</h3><span>{filteredArchivedConcepts.length} archived</span></div>
              <div className="catalog-entity-list">
                {filteredArchivedConcepts.map((item) => <article className="catalog-entity archived" key={item.id}>
                  <div className="catalog-entity-main"><div className="catalog-entity-title"><strong>{item.name}</strong><span className="catalog-archived-label">ARCHIVED</span></div>
                    <div className="catalog-entity-meta"><span>{(item.input_type ?? "CHECKBOX").toLowerCase()}</span>{item.input_type === "DROPDOWN" && <span>{(item.options ?? []).length} options</span>}</div></div>
                  <div className="catalog-entity-actions"><button type="button" aria-label={"Edit " + item.name} onClick={(event) => editConcept(item, event.currentTarget)} disabled={saving}>EDIT</button>
                    {item.input_type === "DROPDOWN" && <button type="button" aria-label={"Manage options for " + item.name} onClick={() => manageConceptOptions(item)} disabled={saving}>OPTIONS</button>}
                    <button type="button" aria-label={"Restore " + item.name} onClick={() => toggleConceptArchive(item)} disabled={saving}>RESTORE</button></div>
                </article>)}
                {filteredArchivedConcepts.length === 0 && <p className="catalog-empty">No archived concepts match this search.</p>}
              </div>
            </section>}
            <p className="catalog-list-note">Archived concepts remain in historical Playbook references. They are unavailable for new selections unless restored.</p>
          </section>
        </div>

      <div role="tabpanel" id="playbook-library-panel" aria-labelledby="playbook-library-tab" hidden={tab !== "playbooks"}>
      <div className="playbook-selection-tabs" aria-label="Select Playbook">
        {playbooks.filter((item) => !item.is_archived).map((item) => <button key={item.id} type="button" aria-pressed={selectedPlaybookId === item.id} className={selectedPlaybookId === item.id ? "selected" : ""} onClick={() => setSelectedPlaybookId(item.id)}>{item.name}</button>)}
      </div>
      {showPlaybookEditor && (
        <div className="catalog-modal-backdrop" onMouseDown={closePlaybookEditorFromBackdrop}>
          <section className="catalog-card catalog-editor catalog-modal playbook-definition-modal" role="dialog" aria-modal="true" aria-labelledby="playbook-editor-title" onKeyDown={containDialogTabFocus}>
            <form onSubmit={playbookViewMode ? (event) => event.preventDefault() : savePlaybook} onInvalidCapture={handlePlaybookInvalid}>
              <header className="pb-header">
                <h2 id="playbook-editor-title">{playbookViewMode ? "View playbook" : editingPlaybookId ? "Edit playbook" : "New playbook"}</h2>
                <button className="catalog-modal-close" type="button" aria-label="Close Playbook Definition" onClick={() => cancelPlaybookEdit()}>×</button>
              </header>
              <div className="pb-tabs" role="tablist" aria-label="Playbook editor sections">
                <button id="pb-details-tab" type="button" role="tab" aria-controls="pb-details-panel" aria-selected={playbookEditorTab === "details"} tabIndex={playbookEditorTab === "details" ? 0 : -1} onClick={() => setPlaybookEditorTab("details")} onKeyDown={handlePlaybookTabKeyDown}>Details</button>
                <button id="pb-rules-tab" type="button" role="tab" aria-controls="pb-rules-panel" aria-selected={playbookEditorTab === "rules"} tabIndex={playbookEditorTab === "rules" ? 0 : -1} onClick={() => setPlaybookEditorTab("rules")} onKeyDown={handlePlaybookTabKeyDown}>Rules <span>{usedPlaybookConceptCount}</span></button>
              </div>
              <div className="pb-body">
                <section id="pb-details-panel" className="pb-details-panel" role="tabpanel" aria-labelledby="pb-details-tab" hidden={playbookEditorTab !== "details"}>
                  <div className="pb-fields">
                    <label className="catalog-field pb-full"><span>Playbook name</span>
                      <input ref={playbookNameFieldRef} required readOnly={playbookViewMode} name="name" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.name} onChange={(event) => updatePlaybookField("name", event.target.value)} placeholder="e.g. Reversal setup" />
                    </label>
                    <label className="catalog-field pb-full"><span>Thesis</span>
                      <textarea rows={2} readOnly={playbookViewMode} name="thesis" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.thesis} onChange={(event) => updatePlaybookField("thesis", event.target.value)} placeholder="Why this setup may have an edge" />
                    </label>
                    <label className="catalog-field pb-full"><span>Instruments / timeframes</span>
                      <textarea rows={2} readOnly={playbookViewMode} name="instruments_timeframes" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.instruments_timeframes} onChange={(event) => updatePlaybookField("instruments_timeframes", event.target.value)} placeholder="e.g. EURUSD · 4H / 1H / M15" />
                    </label>
                    <label className="catalog-field"><span>Entry trigger{!playbookDraft.entry_trigger.trim() && <em className="pb-not-defined" aria-hidden="true">Not defined</em>}</span>
                      <textarea rows={2} readOnly={playbookViewMode} name="entry_trigger" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.entry_trigger} onChange={(event) => updatePlaybookField("entry_trigger", event.target.value)} placeholder="What confirms the entry?" />
                    </label>
                    <label className="catalog-field"><span>Stop-loss rule{!playbookDraft.stop_loss_rule.trim() && <em className="pb-not-defined" aria-hidden="true">Not defined</em>}</span>
                      <textarea rows={2} readOnly={playbookViewMode} name="stop_loss_rule" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.stop_loss_rule} onChange={(event) => updatePlaybookField("stop_loss_rule", event.target.value)} placeholder="Where and why is the setup invalidated?" />
                    </label>
                    <label className="catalog-field"><span>Target / exit rule{!playbookDraft.target_exit_rule.trim() && <em className="pb-not-defined" aria-hidden="true">Not defined</em>}</span>
                      <textarea rows={2} readOnly={playbookViewMode} name="target_exit_rule" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.target_exit_rule} onChange={(event) => updatePlaybookField("target_exit_rule", event.target.value)} placeholder="How is the position managed or exited?" />
                    </label>
                    <label className="catalog-field"><span>Invalidation{!playbookDraft.invalidation.trim() && <em className="pb-not-defined" aria-hidden="true">Not defined</em>}</span>
                      <textarea rows={2} readOnly={playbookViewMode} name="invalidation" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.invalidation} onChange={(event) => updatePlaybookField("invalidation", event.target.value)} placeholder="What proves the setup thesis wrong?" />
                    </label>
                    <label className="catalog-field pb-full"><span>Written rules{!playbookDraft.written_rules.trim() && <em className="pb-not-defined" aria-hidden="true">Not defined</em>}</span>
                      <textarea rows={2} readOnly={playbookViewMode} name="written_rules" onKeyDown={playbookViewMode ? handleReadOnlyEditAttempt : undefined} value={playbookDraft.written_rules} onChange={(event) => updatePlaybookField("written_rules", event.target.value)} placeholder="One rule per line" />
                    </label>
                  </div>
                </section>
                <section id="pb-rules-panel" className="pb-rules-panel" role="tabpanel" aria-labelledby="pb-rules-tab" hidden={playbookEditorTab !== "rules"}>
                  <div className="pb-rules-toolbar">
                    <label className="sr-only" htmlFor="pb-concept-search">Search concepts</label>
                    <input id="pb-concept-search" type="search" placeholder="Search concepts" value={playbookConceptSearch} onChange={(event) => setPlaybookConceptSearch(event.target.value)} />
                  </div>
                  <div className="pb-columns" aria-hidden="true"><span>Concept</span><span>Role</span><span>Needed to complete trade</span></div>
                  {(["REQUIRED", "ANY_OF", "VETO", "TAG", "NOT_USED"] as const).map((group) => {
                    const meta = {
                      REQUIRED: { title: "Required", hint: "All must be present" },
                      ANY_OF: { title: "Any of", hint: "At least one must be present" },
                      VETO: { title: "Veto", hint: "Presence disqualifies the setup" },
                      TAG: { title: "Tag", hint: "Recorded only" },
                      NOT_USED: { title: "Not used", hint: "Not part of this Playbook" },
                    }[group];
                    const query = playbookConceptSearch.trim().toLocaleLowerCase();
                    const rows = concepts.filter((concept) => {
                      const rule = playbookDraft.concept_rules.find((item) => item.concept_id === concept.id);
                      if (concept.is_archived && !rule?.used) return false;
                      return (playbookRuleGroups[concept.id] ?? "NOT_USED") === group &&
                        (!query || concept.name.toLocaleLowerCase().includes(query));
                    });
                    const count = group === "NOT_USED"
                      ? playbookDraft.concept_rules.filter((rule) => !rule.used && !concepts.find((concept) => concept.id === rule.concept_id)?.is_archived).length
                      : playbookDraft.concept_rules.filter((rule) => rule.used && rule.role === group).length;
                    const collapsed = group === "NOT_USED" && !showUnusedPlaybookConcepts;
                    if (rows.length === 0) return null;
                    return <section className="pb-group" key={group}>
                      <button className="pb-group-title" type="button" aria-expanded={!collapsed} disabled={group !== "NOT_USED"} onClick={() => group === "NOT_USED" && setShowUnusedPlaybookConcepts((value) => !value)}>
                        <span>{meta.title} <small>{count}</small></span><span>{meta.hint}</span>
                      </button>
                      {!collapsed && rows.map((concept) => {
                        const rule = playbookDraft.concept_rules.find((item) => item.concept_id === concept.id) ?? { concept_id: concept.id, used: false, role: "TAG" as ConceptRole, required_to_save: false };
                        const archivedUsed = concept.is_archived && rule.used;
                        return <div className="pb-row" key={concept.id} data-concept-id={concept.id}>
                          <div className="pb-concept-name"><strong>{concept.name}</strong>{archivedUsed && <><span className="pb-badge">Archived</span><small>Still affects this playbook</small></>}</div>
                          <label className="pb-role-control"><span className="sr-only">Role for {concept.name}</span>
                            <select aria-label={"Role for " + concept.name} value={rule.used ? rule.role : "NOT_USED"} disabled={saving || (concept.is_archived && !rule.used)}
                              onChange={(event) => {
                                if (playbookViewMode) { requestPlaybookEdit(); return; }
                                const value = event.target.value;
                                if (value === "NOT_USED") updatePlaybookRule(concept.id, { used: false });
                                else updatePlaybookRule(concept.id, { used: true, role: value as ConceptRole });
                              }}>
                              <option value="NOT_USED">Not used</option><option value="REQUIRED">Required</option><option value="ANY_OF">Any of</option><option value="VETO">Veto</option><option value="TAG">Tag</option>
                            </select>
                          </label>
                          <label className="pb-required-control"><span>Needed to complete trade</span>
                            <input type="checkbox" aria-label={"Needed to complete trade " + concept.name} checked={rule.required_to_save} disabled={saving || !rule.used}
                              onChange={(event) => playbookViewMode ? requestPlaybookEdit() : updatePlaybookRule(concept.id, { required_to_save: event.target.checked })} />
                          </label>
                        </div>;
                      })}
                    </section>;
                  })}
                </section>
              </div>
              <footer className="pb-footer">
                {!playbookViewMode && editingPlaybookId && <button className="catalog-danger" type="button" disabled={saving} onClick={() => {
                  const editing = playbooks.find((item) => item.id === editingPlaybookId);
                  if (editing) void togglePlaybookArchive(editing);
                }}>Archive playbook</button>}
                {playbookDirty && !playbookViewMode && <span className="pb-unsaved">Unsaved changes</span>}
                <div className="pb-footer-end">
                  {!playbookViewMode && <button className="catalog-secondary" type="button" onClick={() => cancelPlaybookEdit()}>Cancel</button>}
                  {playbookViewMode && <button className="catalog-secondary" type="button" onClick={() => cancelPlaybookEdit()}>Close</button>}
                  {!playbookViewMode && <button className="catalog-primary" type="submit" disabled={saving || !playbookDraft.name.trim()}>{saving ? "Saving…" : editingPlaybookId ? "Save" : "Create"}</button>}
                  {playbookViewMode && <button className="catalog-primary" type="button" onClick={() => setPlaybookViewMode(false)}>Edit playbook</button>}
                </div>
              </footer>
            </form>
          </section>
        </div>
      )}

      <div className="catalog-library-layout">
                  <section className="catalog-card catalog-library" aria-labelledby="playbook-list-title">
            <div className="catalog-list-heading">
              <div><span>IDENTITY / RULES / STATUS</span><h2 id="playbook-list-title">All playbooks</h2></div>
              <div className="catalog-list-actions">
                <button type="button" className="catalog-secondary catalog-archive-toggle" aria-expanded={showArchivedPlaybooks} onClick={() => setShowArchivedPlaybooks((value) => !value)}>{showArchivedPlaybooks ? "HIDE ARCHIVED" : `SHOW ARCHIVED (${filteredArchivedPlaybooks.length})`}</button>
                <button type="button" className="catalog-primary" onClick={newPlaybook} disabled={saving}>+ ADD PLAYBOOK</button>
                <label className="catalog-search">
                <span className="sr-only">Search playbooks</span>
                <input ref={playbookSearchInputRef} aria-label="Search playbooks" placeholder="Search playbooks…" value={playbookSearch}
                  onChange={(event) => setPlaybookSearch(event.target.value)} />
                </label>
              </div>
            </div>
            <div className="catalog-entity-list">
              {filteredPlaybooks.map((item) => {
                const index = playbooks.findIndex((playbook) => playbook.id === item.id);
                return (
                  <article className={item.is_archived ? "catalog-entity archived" : "catalog-entity"} key={item.id}>
                    <div className="catalog-entity-order">
                      <button type="button" aria-label={`Move ${item.name} up`} disabled={saving || index === 0}
                        onClick={() => movePlaybook(item.id, -1)}>↑</button>
                      <button type="button" aria-label={`Move ${item.name} down`} disabled={saving || index === playbooks.length - 1}
                        onClick={() => movePlaybook(item.id, 1)}>↓</button>
                    </div>
                    <div className="catalog-entity-main">
                      <div className="catalog-entity-title">
                        <strong>{item.name}</strong>
                        {item.is_archived && <span className="catalog-archived-label">ARCHIVED</span>}
                      </div>
                      <div className="catalog-entity-meta"><span>{item.selected_concept_ids.length} selected concepts</span></div>
                      {item.thesis && <p className="catalog-entity-summary">{item.thesis}</p>}
                    </div>
                    <div className="catalog-entity-actions">
                      <button type="button" aria-label={"View " + item.name} onClick={(event) => viewPlaybook(item, event.currentTarget)} disabled={saving}>VIEW</button>
                      <button type="button" aria-label={"Edit " + item.name} onClick={(event) => editPlaybook(item, event.currentTarget)} disabled={saving}>EDIT</button>
                      <button type="button" aria-label={"Archive " + item.name} onClick={() => togglePlaybookArchive(item)} disabled={saving}>ARCHIVE</button>
                    </div>
                  </article>
                );
              })}
              {filteredPlaybooks.length === 0 && <p className="catalog-empty">No active playbooks match this search.</p>}
            </div>
            {showArchivedPlaybooks && <section className="catalog-archived-section" aria-label="Archived playbooks">
              <div className="catalog-archived-heading"><h3>Archived playbooks</h3><span>{filteredArchivedPlaybooks.length} archived</span></div>
              <div className="catalog-entity-list">
                {filteredArchivedPlaybooks.map((item) => <article className="catalog-entity archived" key={item.id}>
                  <div className="catalog-entity-main"><div className="catalog-entity-title"><strong>{item.name}</strong><span className="catalog-archived-label">ARCHIVED</span></div>
                    <div className="catalog-entity-meta"><span>{item.selected_concept_ids.length} selected concepts</span></div>
                    {item.thesis && <p className="catalog-entity-summary">{item.thesis}</p>}</div>
                  <div className="catalog-entity-actions"><button type="button" aria-label={"View " + item.name} onClick={(event) => viewPlaybook(item, event.currentTarget)} disabled={saving}>VIEW</button>
                    <button type="button" aria-label={"Edit " + item.name} onClick={(event) => editPlaybook(item, event.currentTarget)} disabled={saving}>EDIT</button>
                    <button type="button" aria-label={"Restore " + item.name} onClick={() => togglePlaybookArchive(item)} disabled={saving}>RESTORE</button></div>
                </article>)}
                {filteredArchivedPlaybooks.length === 0 && <p className="catalog-empty">No archived playbooks match this search.</p>}
              </div>
            </section>}
            <p className="catalog-list-note">Archived Playbooks remain available here for restoration. Existing Trade records and historical references remain intact.</p>
          </section>
      </div>
        {!showPlaybookEditor && selectedPlaybookId && (
          <section className="catalog-card playbook-performance" aria-labelledby="playbook-performance-title">
            {(() => {
              const selected = playbooks.find((item) => item.id === selectedPlaybookId);
              if (!selected) return null;
              return <>
                <div className="playbook-performance-heading">
                  <div><span>SELECTED PLAYBOOK</span><h2 id="playbook-performance-title">{selected.name}</h2>{selected.thesis && <p>{selected.thesis}</p>}
                    <div className="playbook-summary-fields">
                      {[
                        ["Instruments / timeframes", selected.instruments_timeframes],
                        ["Entry trigger", selected.entry_trigger],
                        ["Stop-loss rule", selected.stop_loss_rule],
                        ["Target / exit rule", selected.target_exit_rule],
                        ["Invalidation", selected.invalidation],
                        ["Written rules", selected.written_rules],
                      ].filter(([, value]) => Boolean(value)).map(([label, value]) => <div key={label}><span>{label}</span><p>{value}</p></div>)}
                    </div></div>
                  <div className="catalog-entity-actions">
                    <button ref={performanceEditTriggerRef} type="button" onClick={(event) => editPlaybook(selected, event.currentTarget)} disabled={saving}>EDIT PLAYBOOK</button>
                    <button type="button" onClick={() => togglePlaybookArchive(selected)} disabled={saving}>ARCHIVE PLAYBOOK</button>
                  </div>
                </div>
                {performanceLoading && <p className="catalog-empty" role="status">Loading Playbook performance…</p>}
                {!performanceLoading && playbookPerformance && playbookPerformance.playbook.id === selected.id && <>
                  <div className="playbook-performance-stats">
                    <div><span>TRADES</span><strong>{playbookPerformance.performance.trades}</strong></div>
                    <div><span>WIN RATE</span><strong>{formatPercent(playbookPerformance.performance.win_rate)}</strong></div>
                    <div><span>NET P/L</span><strong>{formatMetric(playbookPerformance.performance.net_pl)}</strong></div>
                    <div><span>NET R</span><strong>{formatMetric(playbookPerformance.performance.net_r)}{playbookPerformance.performance.net_r === null ? "" : "R"}</strong></div>
                    <div><span>PROFIT FACTOR</span><strong>{formatMetric(playbookPerformance.performance.profit_factor)}</strong></div>
                    <div><span>AVERAGE R</span><strong>{formatMetric(playbookPerformance.performance.average_r)}{playbookPerformance.performance.average_r === null ? "" : "R"}</strong></div>
                    <div><span>ADHERENCE</span><strong>{formatPercent(playbookPerformance.performance.average_adherence)}</strong></div>
                    <div><span>VERDICT</span><strong>{playbookPerformance.performance.verdict}</strong></div>
                  </div>
                  <div className="playbook-rules-heading">
                    <div><span>RULE LIBRARY</span><h3>Rules</h3></div>
                    <div className="playbook-rules-actions">
                      <p>{playbookPerformance.eligible_trade_count} eligible Trades · TAKEN and MISSED setups included</p>
                      <button type="button" className="catalog-secondary" onClick={() => {
                        setConceptPickerSelection([]);
                        setShowConceptPicker(true);
                      }}>+ NEW RULE / CONCEPT</button>
                    </div>
                  </div>
                  <div className="playbook-rules-table-wrap"><table className="playbook-rules-table">
                    <thead><tr><th>Rule</th><th>Used</th><th>Role</th><th>Required to save</th><th>Follow rate</th><th>Net R</th><th>Profit factor</th><th>Win rate</th></tr></thead>
                    {roleOptions.map((role) => <tbody key={role.value}>
                      <tr className="playbook-rule-group"><th colSpan={8}><strong>{role.label}</strong><span>{role.meaning}</span></th></tr>
                      {playbookPerformance.concepts.filter((concept) => concept.role === role.value).map((concept) => <tr key={concept.concept_id} className={concept.is_archived ? "archived" : ""}>
                        <td><strong>{concept.name}</strong>{concept.is_archived && <small>ARCHIVED</small>}{concept.flag && <small>{concept.flag}</small>}</td>
                        <td><input type="checkbox" aria-label={`Use ${concept.name} in ${selected.name}`} checked={concept.used} disabled={saving || (concept.is_archived && !concept.used)} onChange={() => requestPerformanceEdit(selected)} /></td>
                        <td>{role.label}</td><td>{concept.required_to_save ? "Yes" : "No"}</td><td>{formatPercent(concept.follow_rate)}</td><td>{formatMetric(concept.net_r)}{concept.net_r === null ? "" : "R"}</td><td>{formatMetric(concept.profit_factor)}</td><td>{formatPercent(concept.win_rate)}</td>
                      </tr>)}
                    </tbody>)}
                  </table></div>
                </>}
              </>;
            })()}
          </section>
        )}
      </div>


      {showConceptPicker && selectedPlaybook && (
        <div className="catalog-modal-backdrop">
          <section className="catalog-card catalog-modal concept-picker-modal" role="dialog" aria-modal="true" aria-labelledby="concept-picker-title" onKeyDown={containDialogTabFocus}>
            <button className="catalog-modal-close" type="button" autoFocus aria-label="Close Concept picker" onClick={() => setShowConceptPicker(false)}>×</button>
            <div className="catalog-card-heading">
              <span>RULE LIBRARY</span>
              <h2 id="concept-picker-title">Add rules to {selectedPlaybook.name}</h2>
              <p>Select active Concepts that are not already attached to this Playbook.</p>
            </div>
            <div className="catalog-concept-options">
              {concepts.filter((concept) => !concept.is_archived && !selectedPlaybook.selected_concept_ids.includes(concept.id)).map((concept) => (
                <label className="catalog-concept-option" key={concept.id}>
                  <input type="checkbox" checked={conceptPickerSelection.includes(concept.id)}
                    onChange={(event) => setConceptPickerSelection((current) => event.target.checked
                      ? [...current, concept.id] : current.filter((id) => id !== concept.id))} />
                  <span><strong>{concept.name}</strong></span>
                </label>
              ))}
            </div>
            <div className="catalog-form-actions">
              <button type="button" className="catalog-primary" disabled={saving || conceptPickerSelection.length === 0} onClick={() => void addSelectedConcepts()}>ADD SELECTED</button>
              <button type="button" className="catalog-secondary" onClick={() => { setShowConceptPicker(false); setTab("concepts"); newConcept(); }}>CREATE NEW CONCEPT</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
