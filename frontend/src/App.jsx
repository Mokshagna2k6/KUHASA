import React, { useEffect, useState } from "react";
import {
  Activity,
  Compass,
  FlaskConical,
  Plus,
  Radio,
  Server,
  ShieldCheck,
  Train,
} from "lucide-react";
import { TrackJourneyModal } from "./components/TrackJourneyModal.jsx";
import { ArchitectureView } from "./views/ArchitectureView.jsx";
import { AuditView } from "./views/AuditView.jsx";
import { CorridorsView } from "./views/CorridorsView.jsx";
import { MonitorView } from "./views/MonitorView.jsx";
import { ScenarioLabView } from "./views/ScenarioLabView.jsx";

const NAV_ITEMS = [
  { id: "monitor", label: "Live Monitor", icon: Activity },
  { id: "corridors", label: "Corridors & Fallbacks", icon: Compass },
  { id: "audit", label: "Cedar Policy & Audit", icon: ShieldCheck },
  { id: "lab", label: "Scenario Lab", icon: FlaskConical },
  { id: "arch", label: "Architecture", icon: Server },
];

export default function App() {
  const [tab, setTab] = useState("monitor");
  const [activeJourneyId, setActiveJourneyId] = useState("demo-1");
  const [data, setData] = useState(null);
  const [journeysList, setJourneysList] = useState([]);
  const [services, setServices] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [activeFixture, setActiveFixture] = useState("safe");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [sim, setSim] = useState({
    d1: 10,
    d2: 0,
    age1: 2,
    age2: 2,
    passenger_buffer_mins: 0,
  });

  function syncSim(journey, evaluation) {
    if (!journey) return;
    const dq = evaluation?.data_quality;
    setSim({
      d1: journey.leg1_delay_mean ?? 0,
      d2: journey.leg2_delay_mean ?? 0,
      age1: dq?.leg1_age_mins ?? 2,
      age2: dq?.leg2_age_mins ?? 2,
      passenger_buffer_mins: journey.passenger_buffer_mins ?? 0,
    });
  }

  async function loadAll(jid = activeJourneyId) {
    setLoading(true);
    setError(null);
    try {
      const [jRes, listRes, polRes] = await Promise.all([
        fetch(`/api/journey/${jid}`),
        fetch("/api/journeys"),
        fetch("/api/policy"),
      ]);
      if (!jRes.ok) throw new Error(`API error ${jRes.status}`);
      const jJson = await jRes.json();
      setData(jJson);
      syncSim(jJson.journey, jJson.evaluation);

      if (listRes.ok) {
        const lJson = await listRes.json();
        setJourneysList(lJson.journeys || []);
        setServices(lJson.services || jJson.services || []);
      }
      if (polRes.ok) {
        setPolicy(await polRes.json());
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll(activeJourneyId);
  }, [activeJourneyId]);

  async function refreshListOnly() {
    const res = await fetch("/api/journeys");
    if (res.ok) {
      const lJson = await res.json();
      setJourneysList(lJson.journeys || []);
    }
  }

  async function handleReEvaluate() {
    setBusy(true);
    try {
      const res = await fetch(`/api/journey/${activeJourneyId}/evaluate`, { method: "POST" });
      const json = await res.json();
      setData((prev) => ({ ...prev, ...json }));
      await refreshListOnly();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleFixture(key) {
    setBusy(true);
    setActiveFixture(key);
    try {
      const res = await fetch(`/api/journey/${activeJourneyId}/fixture/${key}`, {
        method: "POST",
      });
      const json = await res.json();
      setData((prev) => ({ ...prev, ...json }));
      syncSim(json.journey, json.evaluation);
      await refreshListOnly();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSimulate(overrideBody = null) {
    setBusy(true);
    setActiveFixture("custom");
    try {
      const res = await fetch(`/api/journey/${activeJourneyId}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(overrideBody || sim),
      });
      const json = await res.json();
      setData((prev) => ({ ...prev, ...json }));
      await refreshListOnly();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    setBusy(true);
    setActiveFixture("safe");
    try {
      const res = await fetch(`/api/journey/${activeJourneyId}/reset`, { method: "POST" });
      const json = await res.json();
      setData((prev) => ({ ...prev, ...json }));
      syncSim(json.journey, json.evaluation);
      await refreshListOnly();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const status = data?.evaluation?.status || "UNCERTAIN";

  return (
    <div className="app-layout">
      {/* Left Navigation Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Train size={19} />
          </div>
          <div>
            <div className="brand-title">KUHASA</div>
            <div className="brand-sub">Fog Shield v2</div>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${tab === item.id ? "active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="pill pill-sim" style={{ width: "100%", justifyContent: "center" }}>
            <Radio size={12} /> Simulated Telemetry
          </div>
          <div className="sidebar-note">
            No live IRCTC/NTES/IMD feed. Cedar enforces policy; Bedrock explains only.
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="content-area">
        <header className="content-header">
          <div className="header-left">
            <h1 className="page-title">
              {NAV_ITEMS.find((n) => n.id === tab)?.label}
            </h1>
            <span className={`status-pill pill-${status}`}>{status}</span>
          </div>

          <div className="header-actions">
            <select
              className="corridor-select"
              value={activeJourneyId}
              onChange={(e) => setActiveJourneyId(e.target.value)}
              aria-label="Select Journey"
            >
              {journeysList.length > 0 ? (
                journeysList.map(({ journey }) => (
                  <option key={journey.journey_id} value={journey.journey_id}>
                    {journey.origin_station} → {journey.transfer_station} →{" "}
                    {journey.destination_station} ({journey.title})
                  </option>
                ))
              ) : (
                <option value="demo-1">BSB → CNB → NDLS (Varanasi to Delhi)</option>
              )}
            </select>
            <button className="btn-sm" onClick={() => setModalOpen(true)}>
              <Plus size={13} /> Track Journey
            </button>
          </div>
        </header>

        {/* Mobile Nav Strip */}
        <div className="mobile-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`mobile-nav-btn ${tab === item.id ? "active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="verdict-banner ALERT" style={{ marginBottom: 16 }}>
            <strong>API Connection Error:</strong> {error}
          </div>
        )}

        {loading && !data ? (
          <div className="card">Loading KUHASA Fog Shield telemetry…</div>
        ) : (
          <main>
            {tab === "monitor" && (
              <MonitorView
                data={data}
                onRefresh={handleReEvaluate}
                busy={busy}
                onGoLab={() => setTab("lab")}
              />
            )}
            {tab === "corridors" && (
              <CorridorsView
                journeys={journeysList}
                services={services}
                activeJourneyId={activeJourneyId}
                onSelectJourney={(jid) => {
                  setActiveJourneyId(jid);
                  setTab("monitor");
                }}
                onOpenModal={() => setModalOpen(true)}
                activeEvaluation={data?.evaluation}
              />
            )}
            {tab === "audit" && <AuditView data={data} policy={policy} />}
            {tab === "lab" && (
              <ScenarioLabView
                activeFixture={activeFixture}
                sim={sim}
                setSim={setSim}
                onFixture={handleFixture}
                onSimulate={() => handleSimulate()}
                onSimulateNull={() =>
                  handleSimulate({ ...sim, age1: null })
                }
                onReset={handleReset}
                busy={busy}
                onGoMonitor={() => setTab("monitor")}
              />
            )}
            {tab === "arch" && <ArchitectureView />}
          </main>
        )}
      </div>

      <TrackJourneyModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(newId) => {
          setActiveJourneyId(newId);
          loadAll(newId);
          setTab("monitor");
        }}
      />
    </div>
  );
}
