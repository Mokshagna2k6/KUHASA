import React, { useEffect, useState } from "react";
import { Clock, Plus, Shield, User } from "lucide-react";
import { DemoHarnessToolbar } from "./components/DemoHarnessToolbar.jsx";
import { TrackJourneyModal } from "./components/TrackJourneyModal.jsx";
import { ArchitectureView } from "./views/ArchitectureView.jsx";
import { AuditView } from "./views/AuditView.jsx";
import { CorridorsView } from "./views/CorridorsView.jsx";
import { MonitorView } from "./views/MonitorView.jsx";
import { ScenarioLabView } from "./views/ScenarioLabView.jsx";

const NAV_TABS = [
  { id: "monitor", label: "3 AM Glance" },
  { id: "corridors", label: "Corridors & Fallbacks" },
  { id: "audit", label: "Cedar Audit" },
  { id: "lab", label: "Scenario Lab" },
  { id: "arch", label: "Architecture" },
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

  async function handleSweep() {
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

  return (
    <div className="min-h-screen pb-24">
      {/* Tactical Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/60 bg-[#090A0F]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#11131C] text-sky-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                <span>KUHASA // FOG SHIELD</span>
              </div>
              <div className="hidden items-center gap-2 font-mono text-[11px] text-slate-400 sm:flex">
                <span className="inline-flex items-center gap-1.5 text-emerald-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Simulated Engine Active
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> 03:14:00 AM IST
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <User className="h-3 w-3" /> Passenger: Asha
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs + Corridor Picker */}
          <div className="flex flex-wrap items-center gap-2">
            <nav className="flex items-center gap-1 rounded-lg border border-slate-800/60 bg-[#11131C] p-1">
              {NAV_TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    tab === t.id
                      ? "bg-sky-500/20 text-sky-300"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            <select
              className="max-w-[230px] rounded-lg border border-slate-800 bg-[#0E131F] px-2.5 py-1.5 font-mono text-xs text-slate-200"
              value={activeJourneyId}
              onChange={(e) => setActiveJourneyId(e.target.value)}
              aria-label="Select Corridor"
            >
              {journeysList.length > 0 ? (
                journeysList.map(({ journey }) => (
                  <option key={journey.journey_id} value={journey.journey_id}>
                    {journey.origin_station} → {journey.transfer_station} →{" "}
                    {journey.destination_station}
                  </option>
                ))
              ) : (
                <option value="demo-1">BSB → CNB → NDLS</option>
              )}
            </select>

            <button className="btn-sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Track
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-5">
        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            <strong>API Connection Error:</strong> {error}
          </div>
        )}

        {loading && !data ? (
          <div className="glass-card p-6 text-sm text-slate-300">
            Loading KUHASA Fog Shield telemetry…
          </div>
        ) : (
          <>
            {tab === "monitor" && <MonitorView data={data} />}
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
                onSimulateNull={() => handleSimulate({ ...sim, age1: null })}
                onReset={handleReset}
                busy={busy}
                onGoMonitor={() => setTab("monitor")}
              />
            )}
            {tab === "arch" && <ArchitectureView />}
          </>
        )}
      </main>

      {/* Sticky Bottom Demo Scenario Control Deck */}
      <DemoHarnessToolbar
        activeFixture={activeFixture}
        onFixture={handleFixture}
        onSweep={handleSweep}
        busy={busy}
      />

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
