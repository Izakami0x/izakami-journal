import { useEffect, useRef, useState } from "react";
import SettingsPage from "./SettingsPage";
import PlaybooksPage from "./PlaybooksPage";
import TradePage from "./TradePage";
import DashboardPage from "./DashboardPage";
import { EMPTY_DASHBOARD_FILTERS, type DashboardFilters } from "./dashboardFilters";
import ReportsPage from "./ReportsPage";

const areas = [
  { id: "dashboard", label: "Dashboard", code: "01" },
  { id: "journal", label: "Journal", code: "02" },
  { id: "reports", label: "Reports", code: "03" },
  { id: "playbooks", label: "Playbooks", code: "04" },
  { id: "settings", label: "Settings", code: "05" },
] as const;

type AreaId = (typeof areas)[number]["id"];

const descriptions: Record<AreaId, string> = {
  dashboard: "Does this playbook pay, and do you follow it?",
  journal: "Record and review each setup with its context and evidence.",
  reports: "Explore the workbook-defined breakdowns and comparisons.",
  playbooks: "Define each setup once. The journal checklist is built from it.",
  settings: "Configure the assumptions and reference lists used by the journal.",
};

export default function App() {
  const [activeArea, setActiveArea] = useState<AreaId>("dashboard");
  const [darkMode, setDarkMode] = useState(false);
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
  const [dashboardFilters, setDashboardFilters] = useState<DashboardFilters>(EMPTY_DASHBOARD_FILTERS);
  const pageTitleRef = useRef<HTMLHeadingElement>(null);
  const previousAreaRef = useRef(activeArea);
  const active = areas.find((area) => area.id === activeArea)!;

  useEffect(() => {
    if (previousAreaRef.current !== activeArea) {
      previousAreaRef.current = activeArea;
      pageTitleRef.current?.focus();
    }
  }, [activeArea]);

  return (
    <div className={darkMode ? "app-shell theme-dark" : "app-shell"}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Izakami Journal home">
          <span className="brand-mark" aria-hidden="true">I.</span>
          <span className="brand-copy">
            <strong>IZAKAMI JOURNAL</strong>
            <small>LOCAL TRADING WORKSPACE</small>
          </span>
        </a>
        <nav className="primary-nav" aria-label="Primary navigation">
          {areas.map((area) => (
            <button
              className={activeArea === area.id ? "nav-item active" : "nav-item"}
              aria-label={area.label}
              key={area.id}
              type="button"
              aria-current={activeArea === area.id ? "page" : undefined}
              onClick={() => { if (area.id !== "journal") setSelectedTradeId(null); setActiveArea(area.id); }}
            >
              <span className="nav-code" aria-hidden="true">{area.code}</span>
              <span>{area.label}</span>
              {activeArea === area.id && <span className="nav-indicator" aria-hidden="true" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="local-indicator" aria-hidden="true" />
          <span>LOCAL WORKSPACE</span>
          <small>PRIVATE BY DEFAULT</small>
        </div>
      </aside>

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
              {darkMode ? "LIGHT" : "DARK"}
            </button>
          </div>
          {activeArea === "dashboard" ? (
            <DashboardPage filters={dashboardFilters} onFiltersChange={setDashboardFilters} onSelectTrade={(id) => { setSelectedTradeId(id); setActiveArea("journal"); }} />
          ) : activeArea === "settings" ? (
            <SettingsPage />
          ) : activeArea === "reports" ? (
            <ReportsPage filters={dashboardFilters} />
          ) : activeArea === "playbooks" ? (
            <PlaybooksPage />
          ) : activeArea === "journal" ? (
            <TradePage initialTradeId={selectedTradeId} filters={dashboardFilters} onFiltersChange={setDashboardFilters} />
          ) : (
            <div className="foundation-panel">
              <div className="panel-index">FOUNDATION / 00{active.code}</div>
              <h2>{active.label} workspace</h2>
              <p>
                The application foundation is in place. This area will be implemented
                against the approved workbook specification in its scheduled phase.
              </p>
              <div className="panel-divider" />
              <div className="panel-foot">
                <span>NO JOURNAL DATA HAS BEEN CREATED</span>
                <span>BUILD 0.1.0 / FOUNDATION</span>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
