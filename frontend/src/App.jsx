import React, { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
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

  async function loadInitial() {
    setLoading(true);
    setError(null);
    try {
      const [jRes, hRes] = await Promise.all([
        fetch("/api/journey/demo-1"),
        fetch("/api/health"),
      ]);
      if (!jRes.ok) throw new Error(`Backend unavailable (${jRes.status})`);
      const jJson = await jRes.json();
      setData(jJson);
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

  async function handleSelectFixture(key) {
    setBusy(true);
    setActiveFixture(key);
    setError(null);
    try {
      const res = await fetch(`/api/journey/demo-1/fixture/${key}`, { method: "POST" });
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
      const res = await fetch("/api/journey/demo-1/evaluate", { method: "POST" });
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
      </div>
    </MotionConfig>
  );
}
