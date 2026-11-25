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

  return (
    <div className="settings-page">
      <div className="settings-toolbar">
        <div>
          <div className="settings-eyebrow">LOCAL CONFIGURATION</div>
          <p>Changes are saved to the local journal database, not to browser storage.</p>
        </div>
        <button className="settings-save" type="button" onClick={saveSettings} disabled={saving}>
          {saving ? "SAVING…" : "SAVE SETTINGS"}
        </button>
      </div>

      {error && <div className="settings-feedback settings-feedback-error" role="alert">{error}</div>}
      {savedMessage && <div className="settings-feedback" role="status">{savedMessage}</div>}

      <section className="settings-card" aria-labelledby="settings-account-title">
        <div className="settings-card-heading">
          <span>01 / GENERAL</span>
          <div>
            <h2 id="settings-account-title">Account assumptions</h2>
            <p>Set the starting capital used by the journal.</p>
          </div>
        </div>
        <div className="settings-fields settings-fields-single">
          <label className="settings-field">
            <span>Starting balance</span>
            <input
              aria-label="Starting balance"
              inputMode="decimal"
              value={profile.starting_balance}
              onChange={(event) => updateProfile("starting_balance", event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="settings-card" aria-labelledby="settings-pnl-title">
        <div className="settings-card-heading">
          <span>02 / CALCULATION</span>
          <div>
            <h2 id="settings-pnl-title">P/L calculation mode</h2>
            <p>Choose how the journal interprets profit, loss, and 1R.</p>
          </div>
        </div>
        <div className="settings-fields settings-fields-two">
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
          <label className="settings-field">
            <span>Assumed risk per trade</span>
            <input
              aria-label="Assumed risk per trade"
              inputMode="decimal"
              value={profile.assumed_risk}
              onChange={(event) => updateProfile("assumed_risk", event.target.value)}
            />
          </label>
        </div>
        <p className="settings-note">
          In R-only mode, assumed risk defines monetary 1R. Currency mode uses position size,
          instrument multiplier, and fees according to the workbook rules.
        </p>
      </section>

      <section className="settings-card" aria-labelledby="settings-instruments-title">
        <div className="settings-card-heading">
          <span>03 / INSTRUMENTS</span>
          <div>
            <h2 id="settings-instruments-title">Instrument multipliers</h2>
            <p>Multipliers are used only in Currency P/L mode.</p>
          </div>
        </div>
        <div className="settings-list">
          {settings.instruments.map((instrument, index) => (
            <div className="settings-list-row instrument-row" key={`${instrument.symbol}-${index}`}>
              <label className="settings-field">
                <span>Symbol</span>
                <input
                  aria-label={`Instrument symbol ${index + 1}`}
                  value={instrument.symbol}
                  onChange={(event) => updateInstrument(index, "symbol", event.target.value)}
                />
              </label>
              <label className="settings-field">
                <span>Value per point</span>
                <input
                  aria-label={`Multiplier for ${instrument.symbol}`}
                  inputMode="decimal"
                  value={instrument.value_per_point}
                  onChange={(event) => updateInstrument(index, "value_per_point", event.target.value)}
                />
              </label>
              <button
                className="settings-remove"
                type="button"
                aria-label={`Remove ${instrument.symbol}`}
                onClick={() => removeInstrument(instrument.symbol)}
              >
                REMOVE
              </button>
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
            <input aria-label="New instrument multiplier" inputMode="decimal"
              value={multiplierDraft} onChange={(event) => setMultiplierDraft(event.target.value)} />
          </label>
          <button className="settings-add" type="button" onClick={addInstrument} disabled={!symbolDraft.trim()}>
            ADD INSTRUMENT
          </button>
        </div>
      </section>

      <section className="settings-card" aria-labelledby="settings-sessions-title">
        <div className="settings-card-heading">
          <span>04 / TIME WINDOWS</span>
          <div>
            <h2 id="settings-sessions-title">Trading sessions</h2>
            <p>Four fixed session slots. Hours use the local time in which trades are logged.</p>
          </div>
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

      <section className="settings-card" aria-labelledby="settings-thresholds-title">
        <div className="settings-card-heading">
          <span>05 / ANALYSIS</span>
          <div>
            <h2 id="settings-thresholds-title">Analysis thresholds</h2>
            <p>Minimum sample sizes, activity limits, and adherence targets.</p>
          </div>
        </div>
        <div className="settings-fields settings-fields-three">
          <label className="settings-field">
            <span>Minimum trades / playbook</span>
            <input aria-label="Minimum trades per playbook" type="number" min="1" step="1"
              value={profile.min_trades_playbook}
              onChange={(event) => updateProfile("min_trades_playbook", Number(event.target.value))} />
          </label>
          <label className="settings-field">
            <span>Minimum trades / breakdown</span>
            <input aria-label="Minimum trades per breakdown" type="number" min="1" step="1"
              value={profile.min_trades_breakdown}
              onChange={(event) => updateProfile("min_trades_breakdown", Number(event.target.value))} />
          </label>
          <label className="settings-field">
            <span>Losing streak alert</span>
            <input aria-label="Losing streak alert" type="number" min="1" step="1"
              value={profile.losing_streak_alert}
              onChange={(event) => updateProfile("losing_streak_alert", Number(event.target.value))} />
          </label>
          <label className="settings-field">
            <span>Maximum trades / day</span>
            <input aria-label="Maximum trades per day" type="number" min="1" step="1"
              value={profile.max_trades_day}
              onChange={(event) => updateProfile("max_trades_day", Number(event.target.value))} />
          </label>
          <label className="settings-field">
            <span>Maximum trades / week</span>
            <input aria-label="Maximum trades per week" type="number" min="1" step="1"
              value={profile.max_trades_week}
              onChange={(event) => updateProfile("max_trades_week", Number(event.target.value))} />
          </label>
          <label className="settings-field">
            <span>Plan-followed threshold</span>
            <input aria-label="Plan-followed threshold" inputMode="decimal"
              value={profile.plan_followed_threshold}
              onChange={(event) => updateProfile("plan_followed_threshold", event.target.value)} />
          </label>
          <label className="settings-field">
            <span>Rule-adherence target</span>
            <input aria-label="Rule-adherence target" inputMode="decimal"
              value={profile.rule_adherence_target}
              onChange={(event) => updateProfile("rule_adherence_target", event.target.value)} />
          </label>
        </div>
      </section>

      <section className="settings-card" aria-labelledby="settings-tags-title">
        <div className="settings-card-heading">
          <span>06 / DISCIPLINE</span>
          <div>
            <h2 id="settings-tags-title">Mistake tags</h2>
            <p>The reserved “None” option is fixed. Other tags can be added or removed.</p>
          </div>
        </div>
        <div className="settings-tag-list">
          {settings.mistake_tags.map((tag, index) => (
            <div className="settings-tag-row" key={`${tag}-${index}`}>
              <span className="settings-tag-order">{String(index + 1).padStart(2, "0")}</span>
              <span className="settings-tag-value">{tag}</span>
              {tag === "None" ? (
                <span className="settings-tag-fixed">FIXED</span>
              ) : (
                <button className="settings-remove" type="button" aria-label={`Remove tag ${tag}`}
                  onClick={() => removeTag(tag)}>REMOVE</button>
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
          <button className="settings-add" type="button" onClick={addTag} disabled={!tagDraft.trim()}>
            ADD TAG
          </button>
        </div>
      </section>

      <section className="settings-card settings-future-card" aria-labelledby="settings-portability-title">
        <div className="settings-card-heading">
          <span>07 / DATA PORTABILITY</span>
          <div>
            <h2 id="settings-portability-title">Import, export, backup, and recovery</h2>
            <p>This workflow is specified, but its implementation is scheduled separately.</p>
          </div>
        </div>
        <p className="settings-note">
          No backup or restore action is available yet. Exported .izj files will be unencrypted
          and readable by anyone who obtains them. Do not treat this screen as a backup.
        </p>
      </section>

      <div className="settings-bottom-bar">
        <span>SETTINGS ARE STORED LOCALLY ON THIS DEVICE</span>
        <button className="settings-save" type="button" onClick={saveSettings} disabled={saving}>
          {saving ? "SAVING…" : "SAVE SETTINGS"}
        </button>
      </div>
    </div>
  );
}
