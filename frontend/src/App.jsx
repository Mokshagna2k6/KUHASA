import React, { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Plus } from "lucide-react";
import { AddJourneyModal } from "./components/AddJourneyModal.jsx";
import { AlternativeCard } from "./components/AlternativeCard.jsx";
import { Header } from "./components/Header.jsx";
import { HowItWorks } from "./components/HowItWorks.jsx";
import { NotificationList } from "./components/NotificationList.jsx";
import { RailwayRoute } from "./components/RailwayRoute.jsx";
import { RiskEvidence } from "./components/RiskEvidence.jsx";
import { ScenarioStudio } from "./components/ScenarioStudio.jsx";
import { VerdictPanel } from "./components/VerdictPanel.jsx";

function SkeletonView() {
  return (
    <div className="space-y-6">
      <div className="editorial-card h-56 animate-pulse p-8" />
      <div className="editorial-card h-44 animate-pulse p-8" />
      <div className="editorial-card h-48 animate-pulse p-8" />
    </div>
  );
}

export default function App() {
  const [isDemo, setIsDemo] = useState(
    () => typeof window !== "undefined" && window.location.pathname === "/demo"
  );
  const [activeJourneyId, setActiveJourneyId] = useState("demo-1");
  const [journeysList, setJourneysList] = useState([]);
  const [fogProfiles, setFogProfiles] = useState({});
  const [activeFogProfile, setActiveFogProfile] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [data, setData] = useState(null);
  const [healthMode, setHealthMode] = useState("local");
  const [activeFixture, setActiveFixture] = useState("safe");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sweepState, setSweepState] = useState({ status: "idle", message: "" });

  function toggleDemo(nextDemo) {
    setIsDemo(nextDemo);
    const nextPath = nextDemo ? "/demo" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    const onPop = () => setIsDemo(window.location.pathname === "/demo");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  async function loadInitial(jid = activeJourneyId) {
    setLoading(true);
    setError(null);
    try {
      const [jRes, listRes, hRes] = await Promise.all([
        fetch(`/api/journey/${jid}`),
        fetch("/api/journeys"),
        fetch("/api/health"),
      ]);
      if (!jRes.ok) throw new Error(`Backend unavailable (${jRes.status})`);
      const jJson = await jRes.json();
      setData(jJson);
      if (listRes.ok) {
        const lJson = await listRes.json();
        setJourneysList(lJson.journeys || []);
        setFogProfiles(lJson.fog_profiles || {});
      }
      if (hRes.ok) {
        const hJson = await hRes.json();
        setHealthMode(hJson.mode || "local");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInitial(activeJourneyId);
  }, [activeJourneyId]);

  async function handleSelectFixture(key) {
    setBusy(true);
    setActiveFixture(key);
    setError(null);
    try {
      const res = await fetch(`/api/journey/${activeJourneyId}/fixture/${key}`, { method: "POST" });
      if (!res.ok) throw new Error(`Fixture request failed (${res.status})`);
      const json = await res.json();
      setData((prev) => ({ ...prev, ...json }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRunSweep() {
    setSweepState({ status: "loading", message: "" });
    try {
      const res = await fetch(`/api/journey/${activeJourneyId}/evaluate`, { method: "POST" });
      if (!res.ok) throw new Error(`Sweep failed (${res.status})`);
      const json = await res.json();
      setData((prev) => ({ ...prev, ...json }));
      setSweepState({
        status: "success",
        message: `Sweep completed (${json.evaluation?.status})`,
      });
    } catch (err) {
      setSweepState({ status: "error", message: err.message });
    }
  }

  async function handleSelectFogProfile(profileKey) {
    setActiveFogProfile(profileKey);
    if (!profileKey) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/journey/${activeJourneyId}/fog/${profileKey}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Fog profile failed (${res.status})`);
      const json = await res.json();
      setData((prev) => ({ ...prev, ...json }));
      const listRes = await fetch("/api/journeys");
      if (listRes.ok) {
        const lJson = await listRes.json();
        setJourneysList(lJson.journeys || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function jumpToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const status = data?.evaluation?.status || "UNCERTAIN";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F6F4EF] text-[#202C39]">
        <Header
          status={status}
          isDemo={isDemo}
          onToggleDemo={toggleDemo}
          onJumpSection={jumpToSection}
        />

        <main className="mx-auto max-w-[1200px] space-y-6 px-5 py-8 sm:px-8 sm:py-10">
          {error && (
            <div className="editorial-card border-l-4 border-l-[#B84038] p-5">
              <div className="font-display text-sm font-semibold text-[#B84038]">
                Connection telemetry unavailable
              </div>
              <p className="mt-1 text-xs text-[#697581]">
                {error}. Verify the Python backend is running on port 8000, then retry.
              </p>
              <button
                onClick={loadInitial}
                className="mt-3 min-h-[44px] rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] px-4 py-2 text-xs font-medium text-[#202C39]"
              >
                Retry connection
              </button>
            </div>
          )}

          {loading && !data ? (
            <SkeletonView />
          ) : data ? (
            <>
              {isDemo && (
                <ScenarioStudio
                  data={data}
                  activeFixture={activeFixture}
                  onSelectFixture={handleSelectFixture}
                  onRunSweep={handleRunSweep}
                  sweepState={sweepState}
                  busy={busy}
                />
              )}

              {/* Restrained Corridor & Time-of-Day Fog Bar */}
              <div className="editorial-card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Select route"
                    value={activeJourneyId}
                    onChange={(e) => {
                      setActiveFogProfile("");
                      setActiveJourneyId(e.target.value);
                    }}
                    className="min-h-[44px] max-w-[360px] rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] px-3 py-2 text-xs font-medium text-[#202C39] focus:border-[#C65D3A] focus:outline-none"
                  >
                    {journeysList
                      .filter(
                        ({ evaluation: ev }) =>
                          statusFilter === "ALL" || ev?.status === statusFilter
                      )
                      .map(({ journey: j, evaluation: ev }) => (
                        <option key={j.journey_id} value={j.journey_id}>
                          {j.origin_station} → {j.transfer_station} → {j.destination_station} •{" "}
                          {j.title} ({ev?.status || "—"})
                        </option>
                      ))}
                  </select>

                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="min-h-[44px] rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#697581] focus:border-[#C65D3A] focus:outline-none"
                  >
                    <option value="ALL">All routes ({journeysList.length})</option>
                    <option value="SAFE">SAFE</option>
                    <option value="WATCH">WATCH</option>
                    <option value="ALERT">ALERT</option>
                    <option value="UNCERTAIN">UNCERTAIN</option>
                  </select>

                  <select
                    aria-label="Time of day fog simulation"
                    value={activeFogProfile}
                    onChange={(e) => handleSelectFogProfile(e.target.value)}
                    disabled={busy}
                    className="min-h-[44px] rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#202C39] focus:border-[#C65D3A] focus:outline-none"
                  >
                    <option value="">Time-of-day fog: Default</option>
                    {Object.entries(fogProfiles).map(([k, p]) => (
                      <option key={k} value={k}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => setModalOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs font-medium text-[#202C39] transition-colors hover:border-[#202C39]/40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Track another train
                </button>
              </div>

              {/* Passenger Experience */}
              <VerdictPanel evaluation={data.evaluation} />
              <RailwayRoute journey={data.journey} evaluation={data.evaluation} />
              <RiskEvidence journey={data.journey} evaluation={data.evaluation} />
              <AlternativeCard journey={data.journey} evaluation={data.evaluation} />
              <NotificationList alerts={data.alerts || []} snsLog={data.sns_log || []} />
              <HowItWorks
                evaluation={data.evaluation}
                healthMode={healthMode}
                defaultOpen={isDemo}
              />
            </>
          ) : null}

          <footer className="border-t border-[#E7E3DA] pt-6 text-xs leading-relaxed text-[#697581]">
            Timetables, delays, and fallback services are seeded demonstration fixtures. No live
            IRCTC, NTES, or IMD feed is used and no seat availability is implied. Cedar enforces
            deterministic policy; Amazon Bedrock explains calculated facts only.
          </footer>
        </main>

        <AddJourneyModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onCreated={(newId) => {
            setActiveJourneyId(newId);
            loadInitial(newId);
          }}
        />
      </div>
    </MotionConfig>
  );
}
