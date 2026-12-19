import React, { useEffect, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Plus } from "lucide-react";
import { apiFetch } from "./api.js";
import { AddJourneyModal } from "./components/AddJourneyModal.jsx";
import { AlternativeCard } from "./components/AlternativeCard.jsx";
import { Header } from "./components/Header.jsx";
import { HowItWorks } from "./components/HowItWorks.jsx";
import { NotificationList } from "./components/NotificationList.jsx";
import { RailwayRoute } from "./components/RailwayRoute.jsx";
import { RiskEvidence } from "./components/RiskEvidence.jsx";
import { ScenarioStudio } from "./components/ScenarioStudio.jsx";
import { TrainSelect } from "./components/TrainSelect.jsx";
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
  const [leg1Trains, setLeg1Trains] = useState([]);
  const [leg2Trains, setLeg2Trains] = useState([]);
  const [selectedLeg1Id, setSelectedLeg1Id] = useState("l1-12559");
  const [selectedLeg2Id, setSelectedLeg2Id] = useState("l2-12301");
  const [fogProfiles, setFogProfiles] = useState({});
  const [activeFogProfile, setActiveFogProfile] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [data, setData] = useState(null);
  const [healthMode, setHealthMode] = useState("local");
  const [activeFixture, setActiveFixture] = useState("safe");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sweepState, setSweepState] = useState({
    status: "idle",
    message: "",
    results: null,
    allPassed: null,
  });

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

  async function loadInitial() {
    setLoading(true);
    setError(null);
    try {
      const [jRes, tRes, hRes] = await Promise.all([
        apiFetch("/api/journey/demo-1"),
        apiFetch("/api/trains"),
        apiFetch("/api/health"),
      ]);
      if (!jRes.ok) throw new Error(`Backend unavailable (${jRes.status})`);
      setData(await jRes.json());
      if (tRes.ok) {
        const tJson = await tRes.json();
        setLeg1Trains(tJson.leg1_trains || []);
        setLeg2Trains(tJson.leg2_trains || []);
        setFogProfiles(tJson.fog_profiles || {});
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
    loadInitial();
  }, []);

  const selectedLeg1 = useMemo(
    () => leg1Trains.find((t) => t.id === selectedLeg1Id) || leg1Trains[0],
    [leg1Trains, selectedLeg1Id]
  );

  // Dependent Leg 2 options: depart from Leg 1's arrival station after Leg 1's arrival
  const availableLeg2 = useMemo(() => {
    if (!selectedLeg1) return leg2Trains;
    return leg2Trains.filter(
      (t) => t.from_code === selectedLeg1.to_code && t.dep_min > selectedLeg1.arr_min
    );
  }, [leg2Trains, selectedLeg1]);

  async function evaluatePair(l1Id, l2Id, fogKey = activeFogProfile) {
    if (!l1Id || !l2Id) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/pair/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leg1_id: l1Id,
          leg2_id: l2Id,
          fog_profile: fogKey || null,
        }),
      });
      if (!res.ok) throw new Error(`Evaluation failed (${res.status})`);
      setData(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleSelectLeg1(t1) {
    setSelectedLeg1Id(t1.id);
    const matchingL2 = leg2Trains.filter(
      (t2) => t2.from_code === t1.to_code && t2.dep_min > t1.arr_min
    );
    const nextL2 = matchingL2[0]?.id || "";
    setSelectedLeg2Id(nextL2);
    if (nextL2) {
      evaluatePair(t1.id, nextL2, activeFogProfile);
    }
  }

  function handleSelectLeg2(t2) {
    setSelectedLeg2Id(t2.id);
    evaluatePair(selectedLeg1Id, t2.id, activeFogProfile);
  }

  function handleSelectFogProfile(profileKey) {
    setActiveFogProfile(profileKey);
    evaluatePair(selectedLeg1Id, selectedLeg2Id, profileKey);
  }

  async function handleSelectFixture(key) {
    setBusy(true);
    setActiveFixture(key);
    setError(null);
    try {
      const res = await apiFetch(`/api/journey/demo-1/fixture/${key}`, { method: "POST" });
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
    setSweepState({ status: "loading", message: "", results: null, allPassed: null });
    try {
      const res = await apiFetch("/api/verify", { method: "POST" });
      if (!res.ok) throw new Error(`Sweep failed (${res.status})`);
      const json = await res.json();
      setSweepState({
        status: json.all_passed ? "success" : "error",
        message: `${json.passed_count}/${json.total} blueprint fixtures passed`,
        results: json.results,
        allPassed: json.all_passed,
      });
    } catch (err) {
      setSweepState({ status: "error", message: err.message, results: null, allPassed: null });
    }
  }

  async function handleCustomCreated(newId) {
    setBusy(true);
    try {
      const res = await apiFetch(`/api/journey/${newId}`);
      if (res.ok) setData(await res.json());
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

        <main className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 sm:px-8 sm:py-9">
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
                  healthMode={healthMode}
                />
              )}

              <VerdictPanel evaluation={data.evaluation} />
              <RailwayRoute journey={data.journey} evaluation={data.evaluation} />

              {/* Split Leg 1 -> Leg 2 Train Selector + Time-of-Day Fog */}
              {!isDemo && leg1Trains.length > 0 && (
                <section className="rounded-xl border border-[#D9D3C7] bg-[#EDE8DE] p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#D8D1C4] pb-3">
                    <div>
                      <div className="font-mono text-[10px] font-bold tracking-[0.17em] text-[#9C4E36]">CHOOSE YOUR TRAINS</div>
                      <div className="mt-0.5 text-xs text-[#59665F]">The second train starts where the first one arrives.</div>
                    </div>
                    <div className="hidden items-center gap-1.5 font-mono text-[10px] tracking-wide text-[#59665F] sm:flex">
                      <span>LEG 01</span><span className="h-px w-7 bg-[#C65D3A]" /><span>TRANSFER</span><span className="h-px w-7 bg-[#C65D3A]" /><span>LEG 02</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <TrainSelect
                      label="Train 1 · to the transfer"
                      trains={leg1Trains}
                      selectedId={selectedLeg1Id}
                      onSelect={handleSelectLeg1}
                      timeField="arr_min"
                      timeLabel="Arr"
                      disabled={busy}
                    />

                    <TrainSelect
                      label={`Train 2 · onward from ${selectedLeg1?.to_code || "CNB"}`}
                      trains={availableLeg2}
                      selectedId={selectedLeg2Id}
                      onSelect={handleSelectLeg2}
                      timeField="dep_min"
                      timeLabel="Dep"
                      disabled={busy}
                    />

                    <div className="min-w-[200px]">
                      <div className="mb-1 text-[11px] font-medium text-[#697581]">
                        Fog conditions (simulation)
                      </div>
                      <select
                        aria-label="Time of day fog simulation"
                        value={activeFogProfile}
                        onChange={(e) => handleSelectFogProfile(e.target.value)}
                        disabled={busy}
                        className="min-h-[46px] w-full rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#202C39] focus:border-[#C65D3A] focus:outline-none"
                      >
                        <option value="">Baseline schedule</option>
                        {Object.entries(fogProfiles).map(([k, p]) => (
                          <option key={k} value={k}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={() => setModalOpen(true)}
                      className="inline-flex min-h-[46px] items-center gap-1.5 rounded-lg border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs font-medium text-[#202C39] transition-colors hover:border-[#202C39]/40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Custom train
                    </button>
                  </div>
                </section>
              )}

              {/* Passenger Experience */}
              <RiskEvidence journey={data.journey} evaluation={data.evaluation} />
              <AlternativeCard journey={data.journey} evaluation={data.evaluation} />
              <NotificationList alerts={data.alerts || []} healthMode={healthMode} />
              <HowItWorks evaluation={data.evaluation} defaultOpen={false} />
            </>
          ) : null}

          <footer className="border-t border-[#D8D1C4] pt-6 text-xs leading-relaxed text-[#69736B]">
            Timetables and train status are demonstration data. KUHASA does not use a live train
            feed and does not show seat availability.
          </footer>
        </main>

        <AddJourneyModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onCreated={handleCustomCreated}
        />
      </div>
    </MotionConfig>
  );
}
