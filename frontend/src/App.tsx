import { useEffect, useRef, useState } from "react";
import SettingsPage from "./SettingsPage";
import PlaybooksPage from "./PlaybooksPage";
import TradePage from "./TradePage";
import DashboardPage from "./DashboardPage";
import { EMPTY_DASHBOARD_FILTERS, type DashboardFilters } from "./dashboardFilters";
import ReportsPage from "./ReportsPage";

const areas = [
  { id: "dashboard", label: "Dashboard", icon: "gauge", code: 1 },
  { id: "journal", label: "Journal", icon: "book", code: 2 },
  { id: "reports", label: "Reports", icon: "candle", code: 3 },
  { id: "playbooks", label: "Playbooks", icon: "target", code: 4 },
  { id: "settings", label: "Settings", icon: "sliders", code: 5 },
] as const;

type AreaId = (typeof areas)[number]["id"];

const descriptions: Record<AreaId, string> = {
  dashboard: "Does this playbook pay, and do you follow it?",
  journal: "Record and review each setup with its context and evidence.",
  reports: "Explore the workbook-defined breakdowns and comparisons.",
  playbooks: "Define each setup once. The journal checklist is built from it.",
  settings: "Assumptions and lists used by your reports. Saved on this computer.",
};

export default function App() {
  const [activeArea, setActiveArea] = useState<AreaId>("dashboard");
  const [darkMode, setDarkMode] = useState(false);
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
  const [dashboardFilters, setDashboardFilters] = useState<DashboardFilters>(EMPTY_DASHBOARD_FILTERS);
  const [addTradeRequest, setAddTradeRequest] = useState(0);
  const [addTradeFocusTarget, setAddTradeFocusTarget] = useState<HTMLElement | null>(null);
  const [toolbarVisible, setToolbarVisible] = useState(false);
  const pageTitleRef = useRef<HTMLHeadingElement>(null);
  const toolbarRef = useRef<HTMLElement>(null);
  const revealZoneRef = useRef<HTMLButtonElement>(null);
  const previousAreaRef = useRef(activeArea);
  const active = areas.find((area) => area.id === activeArea)!;

  useEffect(() => {
    if (previousAreaRef.current !== activeArea) {
      previousAreaRef.current = activeArea;
      pageTitleRef.current?.focus();
    }
  }, [activeArea]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const target = event.target;
      const overToolbar = target instanceof Node && Boolean(toolbarRef.current?.contains(target));
      const overRevealZone = target instanceof Node && Boolean(revealZoneRef.current?.contains(target));
      const focused = document.activeElement;
      const keyboardFocus = Boolean(
        (focused && toolbarRef.current?.contains(focused)) || focused === revealZoneRef.current,
      );
      const nearLeftEdge = event.clientX <= 44
        && Math.abs(event.clientY - window.innerHeight / 2) <= 190;
      if (keyboardFocus) return;
      setToolbarVisible(overToolbar || overRevealZone || nearLeftEdge);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      const target = event.target;
      const insideToolbar = target instanceof Node && Boolean(toolbarRef.current?.contains(target));
      const insideRevealZone = target instanceof Node && Boolean(revealZoneRef.current?.contains(target));
      if (!insideToolbar && !insideRevealZone) setToolbarVisible(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        setAddTradeFocusTarget(null);
        setSelectedTradeId(null);
        setAddTradeRequest((current) => current + 1);
        setActiveArea("journal");
        return;
      }
      const index = Number(event.key);
      if (!Number.isInteger(index) || index < 1 || index > areas.length) return;
      const area = areas[index - 1]!;
      if (area.id !== "journal") {
        setSelectedTradeId(null);
        setAddTradeRequest(0);
      }
      setActiveArea(area.id);
    };

    document.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className={darkMode ? "app-shell theme-dark" : "app-shell"}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <button
        ref={revealZoneRef}
        className="toolbar-reveal-zone"
        type="button"
        aria-label="Show navigation"
        aria-expanded={toolbarVisible}
        aria-controls="floating-primary-navigation"
        onPointerEnter={() => setToolbarVisible(true)}
        onFocus={() => setToolbarVisible(true)}
        onClick={() => setToolbarVisible(true)}
        onBlur={(event) => {
          if (!toolbarRef.current?.contains(event.relatedTarget as Node | null)) setToolbarVisible(false);
        }}
      />
      <nav
        ref={toolbarRef}
        id="floating-primary-navigation"
        className={toolbarVisible ? "floating-toolbar is-visible" : "floating-toolbar"}
        aria-label="Primary navigation"
        onPointerEnter={() => setToolbarVisible(true)}
        onFocusCapture={() => setToolbarVisible(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setToolbarVisible(false);
        }}
      >
        <svg className="toolbar-icon-defs" aria-hidden="true" focusable="false">
          <defs>
            <symbol id="toolbar-icon-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></symbol>
            <symbol id="toolbar-icon-gauge" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0" /><circle cx="12" cy="12" r="1" /><path d="m13.4 10.6 2.6-2.6M7 12a5 5 0 0 1 5-5" /></symbol>
            <symbol id="toolbar-icon-book" viewBox="0 0 24 24"><path d="M19 4v16H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12ZM19 16H7a2 2 0 0 0-2 2M9 8h6" /></symbol>
            <symbol id="toolbar-icon-candle" viewBox="0 0 24 24"><path d="M4 7a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7ZM6 4v2m0 5v9m4-5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-3Zm2-11v10m0 5v1m4-14a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V6Zm2-2v1m0 6v9" /></symbol>
            <symbol id="toolbar-icon-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1" /><path d="M12 7a5 5 0 1 0 5 5m-4-8a9 9 0 1 0 7.9 8M15 6V3h3m-3 3 6-6m-6 6v3h3" /></symbol>
            <symbol id="toolbar-icon-sliders" viewBox="0 0 24 24"><path d="M4 6h8m4 0h4M4 12h2m4 0h10M4 18h11m4 0h1" /><circle cx="14" cy="6" r="2" /><circle cx="8" cy="12" r="2" /><circle cx="17" cy="18" r="2" /></symbol>
          </defs>
        </svg>
        <button
          className="toolbar-button toolbar-add"
          type="button"
          aria-label="Add trade (N)"
          onClick={(event) => {
            setAddTradeFocusTarget(event.currentTarget);
            setSelectedTradeId(null);
            setAddTradeRequest((current) => current + 1);
            setActiveArea("journal");
          }}
        >
          <svg className="toolbar-icon" aria-hidden="true"><use href="#toolbar-icon-plus" /></svg>
          <span className="toolbar-tip" aria-hidden="true">Add trade</span>
        </button>
        <div className="toolbar-divider" role="separator" />
        {areas.slice(0, 4).map((area) => (
          <button
            key={area.id}
            className={activeArea === area.id ? "toolbar-button is-active" : "toolbar-button"}
            type="button"
            aria-label={area.label}
            aria-current={activeArea === area.id ? "page" : undefined}
            onClick={() => {
              if (area.id !== "journal") {
                setSelectedTradeId(null);
                setAddTradeRequest(0);
              }
              setActiveArea(area.id);
            }}
          >
            <svg className="toolbar-icon" aria-hidden="true"><use href={"#toolbar-icon-" + area.icon} /></svg>
            <span className="toolbar-tip" aria-hidden="true">{area.label}</span>
          </button>
        ))}
        <div className="toolbar-divider" role="separator" />
        <button
          className={activeArea === "settings" ? "toolbar-button is-active" : "toolbar-button"}
          type="button"
          aria-label="Settings"
          aria-current={activeArea === "settings" ? "page" : undefined}
          onClick={() => {
            setSelectedTradeId(null);
            setAddTradeRequest(0);
            setActiveArea("settings");
          }}
        >
          <svg className="toolbar-icon" aria-hidden="true"><use href="#toolbar-icon-sliders" /></svg>
          <span className="toolbar-tip" aria-hidden="true">Settings</span>
        </button>
      </nav>

      <main className="main-panel">
        <section className="page-content" id="main-content" tabIndex={-1} aria-labelledby="page-title">
          <div className="page-heading-row">
            <div>
              <h1 id="page-title" ref={pageTitleRef} tabIndex={-1}>{active.label}</h1>
              <p className="page-description">{descriptions[activeArea]}</p>
            </div>
            <button
              className="theme-toggle"
              type="button"
              onClick={() => setDarkMode((current) => !current)}
              aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"}
            >
              <span aria-hidden="true">{darkMode ? "☼" : "◐"}</span>
              {activeArea === "dashboard" ? (darkMode ? "Light" : "Dark") : (darkMode ? "LIGHT" : "DARK")}
            </button>
          </div>
          {activeArea === "dashboard" ? (
            <DashboardPage filters={dashboardFilters} onFiltersChange={setDashboardFilters} onSelectTrade={(id) => { setSelectedTradeId(id); setActiveArea("journal"); }} />
          ) : activeArea === "settings" ? (
            <SettingsPage />
          ) : activeArea === "reports" ? (
            <ReportsPage filters={dashboardFilters} onFiltersChange={setDashboardFilters} />
          ) : activeArea === "playbooks" ? (
            <PlaybooksPage />
          ) : activeArea === "journal" ? (
            <TradePage key={addTradeRequest} initialTradeId={selectedTradeId} addTradeRequest={addTradeRequest} initialAddTradeFocusTarget={addTradeFocusTarget} filters={dashboardFilters} onFiltersChange={setDashboardFilters} />
          ) : (
            <div className="foundation-panel">
              <div className="panel-index">Foundation / 00{active.code}</div>
              <h2>{active.label} workspace</h2>
              <p>
                The application foundation is in place. This area will be implemented
                against the approved workbook specification in its scheduled phase.
              </p>
              <div className="panel-divider" />
              <div className="panel-foot">
                <span>No journal data has been created</span>
                <span>Build 0.1.0 / Foundation</span>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
