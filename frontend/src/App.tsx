import { useEffect, useRef, useState } from "react";
import DashboardPage from "./DashboardPage";
import SettingsPage from "./SettingsPage";
import PlaybooksPage from "./PlaybooksPage";
import TradePage from "./TradePage";

const areas = [
  { id: "dashboard", label: "Dashboard", code: "01" },
  { id: "journal", label: "Journal", code: "02" },
  { id: "reports", label: "Reports", code: "03" },
  { id: "playbooks", label: "Playbooks", code: "04" },
  { id: "settings", label: "Settings", code: "05" },
] as const;

type AreaId = (typeof areas)[number]["id"];

const descriptions: Record<AreaId, string> = {
  dashboard: "A clear view of performance, risk, execution, and market behaviour.",
  journal: "Record and review each setup with its context and evidence.",
  reports: "Explore the workbook-defined breakdowns and comparisons.",
  playbooks: "Manage concepts and the playbooks built from them.",
  settings: "Configure the assumptions and reference lists used by the journal.",
};

export default function App() {
  const [activeArea, setActiveArea] = useState<AreaId>("dashboard");
  const [darkMode, setDarkMode] = useState(false);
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
            <strong>IZAKAMI</strong>
            <small>JOURNAL / LOCAL</small>
          </span>
        </a>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Primary navigation">
          {areas.map((area) => (
            <button
              className={activeArea === area.id ? "nav-item active" : "nav-item"}
              aria-label={area.label}
              key={area.id}
              type="button"
              aria-current={activeArea === area.id ? "page" : undefined}
              onClick={() => setActiveArea(area.id)}
            >
              <span className="nav-code">{area.code}</span>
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
        <header className="topbar">
          <div className="breadcrumb">IZAKAMI JOURNAL <span>/</span> {active.label.toUpperCase()}</div>
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setDarkMode((current) => !current)}
            aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"}
          >
            <span aria-hidden="true">{darkMode ? "☼" : "◐"}</span>
            {darkMode ? "LIGHT" : "DARK"}
          </button>
        </header>
        <section className="page-content" id="main-content" tabIndex={-1} aria-labelledby="page-title">
          <div className="page-kicker">TRADING PLAYBOOK / RESEARCH JOURNAL</div>
          <div className="page-heading-row">
            <div>
              <h1 id="page-title" ref={pageTitleRef} tabIndex={-1}>{active.label}</h1>
              <p className="page-description">{descriptions[activeArea]}</p>
            </div>
            <div className="workspace-status">
              <span className="status-dot" aria-hidden="true" />
              LOCAL MODE
            </div>
          </div>
          {activeArea === "dashboard" ? (
            <DashboardPage />
          ) : activeArea === "settings" ? (
            <SettingsPage />
          ) : activeArea === "playbooks" ? (
            <PlaybooksPage />
          ) : activeArea === "journal" ? (
            <TradePage />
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
          <footer className="page-footer">
            <span>IZAKAMI JOURNAL</span>
            <span>LOCAL-FIRST · LOOPBACK ONLY</span>
          </footer>
        </section>
      </main>
    </div>
  );
}
