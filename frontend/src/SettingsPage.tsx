import { useEffect, useState } from "react";

interface SettingsProfile {
  starting_balance: string;
  pnl_mode: "R_ONLY" | "CURRENCY";
  assumed_risk: string;
  min_trades_playbook: number;
  min_trades_breakdown: number;
  max_trades_day: number;
  max_trades_week: number;
  plan_followed_threshold: string;
  rule_adherence_target: string;
  losing_streak_alert: number;
}

interface TradingSession {
  id: string;
  name: string;
  start_hour: number;
  display_order: number;
}

interface InstrumentSetting {
  symbol: string;
  value_per_point: string;
}

interface SettingsData {
  profile: SettingsProfile;
  sessions: TradingSession[];
  mistake_tags: string[];
  instruments: InstrumentSetting[];
}

async function responseError(response: Response): Promise<string> {
  try {
    const body: { detail?: unknown } = await response.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((item) => {
          if (typeof item === "object" && item !== null && "msg" in item) {
            return String(item.msg);
          }
          return "Invalid settings value";
        })
        .join("; ");
    }
  } catch {
    // Use the status-based fallback when the response is not JSON.
  }
  return `Request failed (${response.status}). Please review the values and try again.`;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [symbolDraft, setSymbolDraft] = useState("");
  const [multiplierDraft, setMultiplierDraft] = useState("1");
  const [activeSection, setActiveSection] = useState("settings-account");

  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response));
        return (await response.json()) as SettingsData;
      })
      .then((data) => {
        if (active) setSettings(data);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(".settings-section-card[id]"),
    );
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target instanceof HTMLElement) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-12% 0px -68% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [settings !== null]);

  function updateProfile<K extends keyof SettingsProfile>(
    key: K,
    value: SettingsProfile[K],
  ) {
    setSettings((current) =>
      current ? { ...current, profile: { ...current.profile, [key]: value } } : current,
    );
    setSavedMessage("");
  }

  function updateSession(
    index: number,
    key: "name" | "start_hour",
    value: string | number,
  ) {
    setSettings((current) => {
      if (!current) return current;
      const sessions = current.sessions.map((session, itemIndex) => {
        if (itemIndex !== index) return session;
        return key === "name"
          ? { ...session, name: String(value) }
          : { ...session, start_hour: Number(value) };
      });
      return { ...current, sessions };
    });
    setSavedMessage("");
  }

  function updateInstrument(
    index: number,
    key: keyof InstrumentSetting,
    value: string,
  ) {
    setSettings((current) => {
      if (!current) return current;
      const instruments = current.instruments.map((instrument, itemIndex) =>
        itemIndex === index ? { ...instrument, [key]: value } : instrument,
      );
      return { ...current, instruments };
    });
    setSavedMessage("");
  }

  function addTag() {
    const value = tagDraft.trim();
    if (!value || !settings) return;
    setSettings({ ...settings, mistake_tags: [...settings.mistake_tags, value] });
    setTagDraft("");
    setSavedMessage("");
  }

  function removeTag(value: string) {
    if (value === "None" || !settings) return;
    setSettings({
      ...settings,
      mistake_tags: settings.mistake_tags.filter((tag) => tag !== value),
    });
    setSavedMessage("");
  }

  function addInstrument() {
    if (!settings || !symbolDraft.trim()) return;
    setSettings({
      ...settings,
      instruments: [
        ...settings.instruments,
        { symbol: symbolDraft.trim(), value_per_point: multiplierDraft },
      ],
    });
    setSymbolDraft("");
    setMultiplierDraft("1");
    setSavedMessage("");
  }

  function removeInstrument(symbol: string) {
    if (!settings) return;
    setSettings({
      ...settings,
      instruments: settings.instruments.filter((item) => item.symbol !== symbol),
    });
    setSavedMessage("");
  }

  async function saveSettings() {
    if (!settings) return;
    setSaving(true);
    setError("");
    setSavedMessage("");
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const saved = (await response.json()) as SettingsData;
      setSettings(saved);
      setSavedMessage("Settings saved to this device.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="settings-state" role="status">Loading saved settings…</div>;
  }

  if (!settings) {
    return (
      <div className="settings-state settings-error" role="alert">
        {error || "Settings could not be loaded."}
      </div>
    );
  }

  const { profile } = settings;
  const sections = [
    { id: "account", label: "Account & P/L" },
    { id: "thresholds", label: "Thresholds" },
    { id: "instruments", label: "Instruments" },
    { id: "sessions", label: "Sessions" },
    { id: "mistake-tags", label: "Mistake tags" },
    { id: "data-backup", label: "Data & backup" },
  ];

  return (
    <div className="settings-page">
      <div className="settings-toolbar">
        <div>
          <p>Assumptions and lists used by your reports. Saved on this computer.</p>
        </div>
        <button className="settings-save" type="button" onClick={saveSettings} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>

      {error && <div className="settings-feedback settings-feedback-error" role="alert">{error}</div>}
      {savedMessage && <div className="settings-feedback" role="status">{savedMessage}</div>}

      <div className="settings-layout">
        <nav className="settings-section-nav" aria-label="Settings sections">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#settings-${section.id}`}
              aria-current={activeSection === `settings-${section.id}` ? "location" : undefined}
              onClick={() => setActiveSection(`settings-${section.id}`)}
            >
              {section.label}
            </a>
          ))}
        </nav>

        <main className="settings-config-card" aria-label="Settings">
          <section id="settings-account" className="settings-section-card" aria-labelledby="settings-account-title">
            <div className="settings-section-heading">
              <h2 id="settings-account-title">Account &amp; P/L</h2>
              <p>Set the balance and P/L method used by your journal.</p>
            </div>
            <div className="settings-mode-control">
              <label className="settings-field">
                <span>P/L mode</span>
                <select
                  aria-label="P/L mode"
                  value={profile.pnl_mode}
                  onChange={(event) => updateProfile("pnl_mode", event.target.value as SettingsProfile["pnl_mode"])}
                >
                  <option value="R_ONLY">R only</option>
                  <option value="CURRENCY">Currency P/L</option>
                </select>
              </label>
              <p className="settings-field-hint">
                {profile.pnl_mode === "R_ONLY"
                  ? "R only: log prices; R is computed. Assumed risk defines the monetary value of 1R."
                  : "Currency P/L: uses position size, instrument value per point, and fees."}
              </p>
            </div>
            <div className="settings-profile-grid settings-account-grid">
              <label className="settings-field">
                <span>Starting balance</span>
                <input aria-label="Starting balance" inputMode="decimal" value={profile.starting_balance}
                  onChange={(event) => updateProfile("starting_balance", event.target.value)} />
                <small>Base for equity and return percentage.</small>
              </label>
              <label className="settings-field">
                <span>Assumed risk per trade</span>
                <input aria-label="Assumed risk per trade" inputMode="decimal" value={profile.assumed_risk}
                  onChange={(event) => updateProfile("assumed_risk", event.target.value)} />
                <small>What 1R is worth in R-only mode.</small>
              </label>
            </div>
          </section>

          <section id="settings-thresholds" className="settings-section-card" aria-labelledby="settings-thresholds-title">
            <div className="settings-section-heading">
              <h2 id="settings-thresholds-title">Thresholds</h2>
              <p>Configure sample-size requirements and trading discipline limits.</p>
            </div>
            <div className="settings-threshold-groups">
              <div className="settings-threshold-group">
                <h3>Sample size</h3>
                <div className="settings-profile-grid">
                  <label className="settings-field">
                    <span>Minimum trades for a verdict</span>
                    <input aria-label="Minimum trades per playbook" type="number" min="1" step="1"
                      value={profile.min_trades_playbook}
                      onChange={(event) => updateProfile("min_trades_playbook", Number(event.target.value))} />
                    <small>Below this sample, the verdict is too early.</small>
                  </label>
                  <label className="settings-field">
                    <span>Minimum trades per breakdown row</span>
                    <input aria-label="Minimum trades per breakdown" type="number" min="1" step="1"
                      value={profile.min_trades_breakdown}
                      onChange={(event) => updateProfile("min_trades_breakdown", Number(event.target.value))} />
                    <small>Smaller groups receive a low-sample warning.</small>
                  </label>
                </div>
              </div>
              <div className="settings-threshold-group">
                <h3>Limits</h3>
                <div className="settings-profile-grid">
                  <label className="settings-field">
                    <span>Maximum trades per day</span>
                    <input aria-label="Maximum trades per day" type="number" min="1" step="1"
                      value={profile.max_trades_day}
                      onChange={(event) => updateProfile("max_trades_day", Number(event.target.value))} />
                    <small>Daily activity limit.</small>
                  </label>
                  <label className="settings-field">
                    <span>Maximum trades per week</span>
                    <input aria-label="Maximum trades per week" type="number" min="1" step="1"
                      value={profile.max_trades_week}
                      onChange={(event) => updateProfile("max_trades_week", Number(event.target.value))} />
                    <small>Weekly activity limit.</small>
                  </label>
                </div>
              </div>
              <div className="settings-threshold-group">
                <h3>Discipline targets</h3>
                <div className="settings-profile-grid">
                  <label className="settings-field">
                    <span>Plan-followed threshold</span>
                    <input aria-label="Plan-followed threshold" inputMode="decimal"
                      value={profile.plan_followed_threshold}
                      onChange={(event) => updateProfile("plan_followed_threshold", event.target.value)} />
                    <small>1 means every required rule must be met.</small>
                  </label>
                  <label className="settings-field">
                    <span>Rule-adherence target</span>
                    <input aria-label="Rule-adherence target" inputMode="decimal"
                      value={profile.rule_adherence_target}
                      onChange={(event) => updateProfile("rule_adherence_target", event.target.value)} />
                    <small>Target used for adherence comparisons.</small>
                  </label>
                  <label className="settings-field">
                    <span>Losing-streak alert</span>
                    <input aria-label="Losing streak alert" type="number" min="1" step="1"
                      value={profile.losing_streak_alert}
                      onChange={(event) => updateProfile("losing_streak_alert", Number(event.target.value))} />
                    <small>Consecutive losing trades.</small>
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section id="settings-instruments" className="settings-section-card" aria-labelledby="settings-instruments-title">
            <div className="settings-section-heading">
              <h2 id="settings-instruments-title">Instruments</h2>
              <p>Instrument values are editable assumptions used only in Currency P/L mode.</p>
            </div>
            <div className="settings-list">
              {settings.instruments.map((instrument, index) => (
                <div className="settings-list-row instrument-row" key={`${instrument.symbol}-${index}`}>
                  <label className="settings-field">
                    <span>Symbol</span>
                    <input aria-label={`Instrument symbol ${index + 1}`} value={instrument.symbol}
                      onChange={(event) => updateInstrument(index, "symbol", event.target.value)} />
                  </label>
                  <label className="settings-field">
                    <span>Value per point</span>
                    <input aria-label={`Multiplier for ${instrument.symbol}`} inputMode="decimal"
                      value={instrument.value_per_point}
                      onChange={(event) => updateInstrument(index, "value_per_point", event.target.value)} />
                  </label>
                  <button className="settings-remove" type="button" aria-label={`Remove ${instrument.symbol}`}
                    onClick={() => removeInstrument(instrument.symbol)}>Remove</button>
                </div>
              ))}
            </div>
            <div className="settings-add-row">
              <label className="settings-field">
                <span>New symbol</span>
                <input aria-label="New instrument symbol" value={symbolDraft}
                  onChange={(event) => setSymbolDraft(event.target.value)} />
              </label>
              <label className="settings-field">
                <span>Value per point</span>
                <input aria-label="New instrument multiplier" inputMode="decimal" value={multiplierDraft}
                  onChange={(event) => setMultiplierDraft(event.target.value)} />
              </label>
              <button className="settings-add" type="button" onClick={addInstrument}
                disabled={!symbolDraft.trim()}>Add instrument</button>
            </div>
          </section>

          <section id="settings-sessions" className="settings-section-card" aria-labelledby="settings-sessions-title">
            <div className="settings-section-heading">
              <h2 id="settings-sessions-title">Sessions</h2>
              <p>Session hours use the local time recorded on each Trade.</p>
            </div>
            <div className="settings-session-list">
              {settings.sessions.map((session, index) => (
                <div className="settings-session-row" key={session.id}>
                  <span className="settings-session-index">{String(session.display_order).padStart(2, "0")}</span>
                  <label className="settings-field">
                    <span>Session name</span>
                    <input aria-label={`Session name ${index + 1}`} value={session.name}
                      onChange={(event) => updateSession(index, "name", event.target.value)} />
                  </label>
                  <label className="settings-field settings-hour-field">
                    <span>Start hour (0–23)</span>
                    <input aria-label={`Start hour ${index + 1}`} type="number" min="0" max="23" step="1"
                      value={session.start_hour}
                      onChange={(event) => updateSession(index, "start_hour", Number(event.target.value))} />
                  </label>
                </div>
              ))}
            </div>
          </section>

          <section id="settings-mistake-tags" className="settings-section-card" aria-labelledby="settings-tags-title">
            <div className="settings-section-heading">
              <h2 id="settings-tags-title">Mistake tags</h2>
              <p>“None” is reserved. Other tags can be added or removed.</p>
            </div>
            <div className="settings-tag-list">
              {settings.mistake_tags.map((tag, index) => (
                <div className="settings-tag-chip" key={`${tag}-${index}`}>
                  <span>{tag}</span>
                  {tag === "None" ? (
                    <span className="settings-tag-fixed">Fixed</span>
                  ) : (
                    <button className="settings-tag-remove" type="button" aria-label={`Remove tag ${tag}`}
                      onClick={() => removeTag(tag)}>×</button>
                  )}
                </div>
              ))}
            </div>
            <div className="settings-add-row settings-tag-add">
              <label className="settings-field">
                <span>New mistake tag</span>
                <input aria-label="New mistake tag" value={tagDraft}
                  onChange={(event) => setTagDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addTag();
                    }
                  }} />
              </label>
              <button className="settings-add" type="button" onClick={addTag}
                disabled={!tagDraft.trim()}>Add tag</button>
            </div>
          </section>

          <section id="settings-data-backup" className="settings-section-card" aria-labelledby="settings-portability-title">
            <div className="settings-section-heading">
              <h2 id="settings-portability-title">Data &amp; backup</h2>
              <p>Understand what is and is not available for backup today.</p>
            </div>
            <p className="settings-portability-note">
              No backup or restore action is available yet. Exported .izj files will be unencrypted
              and readable by anyone who obtains them. This page is not a backup.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
