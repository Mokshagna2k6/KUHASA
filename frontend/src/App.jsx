import React, { useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Plus } from "lucide-react";
import { apiFetch } from "./api.js";
import { getDemoSessionId } from "./session.js";
import { loadLang, storeLang, translate } from "./utils/i18n.js";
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
    <div className="space-y-6" aria-hidden="true">
      <div className="editorial-card h-56 animate-pulse p-8" />
      <div className="editorial-card h-44 animate-pulse p-8" />
      <div className="editorial-card h-48 animate-pulse p-8" />
    </div>
  );
}

function initialDarkMode() {
  try {
    const saved = window.localStorage.getItem("kuhasa_theme");
    if (saved === "night") return true;
    if (saved === "day") return false;
  } catch {
    /* storage unavailable */
  }
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : false;
}

function errText(err) {
  if (!err) return "Unknown error";
  if (err.name === "AbortError") return "";
  return err.message || "Request failed";
}

export default function App() {
  const [isDemo, setIsDemo] = useState(
    () => typeof window !== "undefined" && window.location.pathname === "/demo"
  );
  const [lang, setLang] = useState(() => loadLang());
  const [isDark, setIsDark] = useState(() => initialDarkMode());
  const [demoSessionId] = useState(() => getDemoSessionId());

  const [leg1Trains, setLeg1Trains] = useState([]);
  const [leg2Trains, setLeg2Trains] = useState([]);
  const [selectedLeg1Id, setSelectedLeg1Id] = useState("l1-12559");
  const [selectedLeg2Id, setSelectedLeg2Id] = useState("l2-12301");
  const [selectedDest, setSelectedDest] = useState("NDLS");
  const [fogProfiles, setFogProfiles] = useState({});
  const [activeFogProfile, setActiveFogProfile] = useState("");
  const [passengerBuffer, setPassengerBuffer] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  const [data, setData] = useState(null);
  const [healthMode, setHealthMode] = useState("local");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [sweepState, setSweepState] = useState({
    status: "idle",
    message: "",
    results: null,
    allPassed: null,
  });

  const requestSeq = useRef(0);
  const evalAbort = useRef(null);
  const lastActionRef = useRef(null);
  const refreshRef = useRef(null);

  const t = (key, vars) => translate(lang, key, vars);

  // ---------- language / theme persistence ----------
  function toggleLang() {
    setLang((prev) => {
      const next = prev === "en" ? "hi" : "en";
      storeLang(next);
      return next;
    });
  }

  useEffect(() => {
    document.documentElement.lang = lang;
    storeLang(lang);
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = isDark ? "night" : "day";
    root.style.colorScheme = isDark ? "dark" : "light";
    try {
      window.localStorage.setItem("kuhasa_theme", isDark ? "night" : "day");
    } catch {
      /* storage unavailable */
    }
  }, [isDark]);

  // ---------- freshness clock ----------
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  // ---------- initial load + mode ----------
  async function loadInitial(signal) {
    setLoading(true);
    setError(null);
    lastActionRef.current = null;
    try {
      const [jRes, tRes, hRes] = await Promise.all([
        apiFetch("/api/journey/demo-1", { signal }),
        apiFetch("/api/trains", { signal }),
        apiFetch("/api/health", { signal }),
      ]);
      if (!jRes.ok) throw new Error(`HTTP ${jRes.status}`);
      const jJson = await jRes.json();
      if (signal?.aborted) return;
      setData(jJson);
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
      setNow(Date.now());
    } catch (err) {
      if (signal?.aborted || err.name === "AbortError") return;
      setError(errText(err));
      lastActionRef.current = () => loadInitial();
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadInitial(controller.signal);
    return () => controller.abort();
  }, []);

  // Latest-wins evaluation requests (pair, fog, simulate, auto refresh).
  async function runEvaluation(url, options, { silentError = false } = {}) {
    const seq = ++requestSeq.current;
    if (evalAbort.current) evalAbort.current.abort();
    const controller = new AbortController();
    evalAbort.current = controller;
    setRecalculating(true);
    if (!silentError) setError(null);
    try {
      const res = await apiFetch(url, { ...options, signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (seq !== requestSeq.current) return null;
      setData((prev) => ({ ...(prev || {}), ...json }));
      setNow(Date.now());
      return json;
    } catch (err) {
      if (err.name === "AbortError" || seq !== requestSeq.current) return null;
      if (!silentError) {
        setError(errText(err));
        lastActionRef.current = () => runEvaluation(url, options, { silentError });
      }
      return null;
    } finally {
      if (seq === requestSeq.current) setRecalculating(false);
    }
  }

  async function resetDemoSession() {
    const seq = ++requestSeq.current;
    if (evalAbort.current) evalAbort.current.abort();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/journey/${demoSessionId}/reset`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (seq !== requestSeq.current) return;
      setData((prev) => ({ ...(prev || {}), ...json }));
      setSweepState({ status: "idle", message: "", results: null, allPassed: null });
      setNow(Date.now());
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(errText(err));
      lastActionRef.current = () => resetDemoSession();
    } finally {
      if (seq === requestSeq.current) setBusy(false);
    }
  }

  async function loadPassengerJourney() {
    const seq = ++requestSeq.current;
    if (evalAbort.current) evalAbort.current.abort();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/journey/demo-1");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (seq !== requestSeq.current) return;
      setData((prev) => ({ ...(prev || {}), ...json }));
      setNow(Date.now());
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(errText(err));
      lastActionRef.current = () => loadPassengerJourney();
    } finally {
      if (seq === requestSeq.current) setBusy(false);
    }
  }

  function applyMode(nextDemo) {
    setIsDemo(nextDemo);
    const nextPath = nextDemo ? "/demo" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (nextDemo) resetDemoSession();
    else loadPassengerJourney();
  }

  function toggleDemo(nextDemo) {
    if (nextDemo === isDemo) return;
    applyMode(nextDemo);
  }

  useEffect(() => {
    const onPop = () => {
      const next = window.location.pathname === "/demo";
      if (next === isDemo) return;
      setIsDemo(next);
      if (next) resetDemoSession();
      else loadPassengerJourney();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  });

  // Periodic re-evaluation only while showing the live passenger journey.
  refreshRef.current = async () => {
    if (isDemo || busy || recalculating) return;
    if (data?.journey?.journey_id !== "demo-1") return;
    await runEvaluation("/api/journey/demo-1/evaluate", { method: "POST" }, { silentError: true });
  };

  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) refreshRef.current?.();
    }, 60000);
    return () => clearInterval(id);
  }, []);

  // ---------- train selection ----------
  const selectedLeg1 = useMemo(
    () => leg1Trains.find((t2) => t2.id === selectedLeg1Id) || leg1Trains[0],
    [leg1Trains, selectedLeg1Id]
  );

  // Onward options: depart from Leg 1's arrival station, after Leg 1 arrives.
  const availableLeg2All = useMemo(() => {
    if (!selectedLeg1) return [];
    return leg2Trains.filter(
      (t2) => t2.from_code === selectedLeg1.to_code && t2.dep_min > selectedLeg1.arr_min
    );
  }, [leg2Trains, selectedLeg1]);

  const destinations = useMemo(() => {
    const seen = new Map();
    for (const t2 of availableLeg2All) {
      if (!seen.has(t2.to_code)) seen.set(t2.to_code, t2.to_name);
    }
    return Array.from(seen, ([code, name]) => ({ code, name }));
  }, [availableLeg2All]);

  const effectiveDest = destinations.some((d) => d.code === selectedDest)
    ? selectedDest
    : destinations[0]?.code || "";

  const availableLeg2 = useMemo(
    () => availableLeg2All.filter((t2) => t2.to_code === effectiveDest),
    [availableLeg2All, effectiveDest]
  );

  async function evaluatePair(l1Id, l2Id, fogKey = activeFogProfile, buffer = passengerBuffer) {
    if (!l1Id || !l2Id) return;
    await runEvaluation("/api/pair/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        leg1_id: l1Id,
        leg2_id: l2Id,
        fog_profile: fogKey || null,
        passenger_buffer_mins: Number(buffer) || 0,
      }),
    });
  }

  function handleSelectLeg1(t1) {
    setSelectedLeg1Id(t1.id);
    const matching = leg2Trains.filter(
      (t2) => t2.from_code === t1.to_code && t2.dep_min > t1.arr_min
    );
    const destCodes = Array.from(new Set(matching.map((t2) => t2.to_code)));
    const nextDest = destCodes.includes(selectedDest) ? selectedDest : destCodes[0] || "";
    setSelectedDest(nextDest);
    const nextL2 = matching.find((t2) => t2.to_code === nextDest);
    setSelectedLeg2Id(nextL2?.id || "");
    if (nextL2) evaluatePair(t1.id, nextL2.id, activeFogProfile, passengerBuffer);
  }

  function handleSelectLeg2(t2) {
    setSelectedLeg2Id(t2.id);
    evaluatePair(selectedLeg1Id, t2.id, activeFogProfile, passengerBuffer);
  }

  function handleSelectDest(code) {
    setSelectedDest(code);
    const nextL2 = availableLeg2All.find((t2) => t2.to_code === code);
    if (nextL2) {
      setSelectedLeg2Id(nextL2.id);
      evaluatePair(selectedLeg1Id, nextL2.id, activeFogProfile, passengerBuffer);
    }
  }

  function handleSelectFogProfile(profileKey) {
    setActiveFogProfile(profileKey);
    evaluatePair(selectedLeg1Id, selectedLeg2Id, profileKey, passengerBuffer);
  }

  function handleBufferCommit() {
    if (selectedLeg1Id && selectedLeg2Id) {
      evaluatePair(selectedLeg1Id, selectedLeg2Id, activeFogProfile, passengerBuffer);
    }
  }

  // ---------- demo fixtures / sweep ----------
  const activeFixture = data?.journey?.active_fixture || null;

  async function handleSelectFixture(key) {
    const seq = ++requestSeq.current;
    if (evalAbort.current) evalAbort.current.abort();
    setBusy(true);
    setError(null);
    lastActionRef.current = () => handleSelectFixture(key);
    try {
      const res = await apiFetch(`/api/journey/${demoSessionId}/fixture/${key}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (seq !== requestSeq.current) return;
      setData((prev) => ({ ...(prev || {}), ...json }));
      setNow(Date.now());
      lastActionRef.current = null;
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(errText(err));
    } finally {
      if (seq === requestSeq.current) setBusy(false);
    }
  }

  async function handleRunSweep() {
    setSweepState({ status: "loading", message: "", results: null, allPassed: null });
    try {
      const res = await apiFetch("/api/verify", { method: "POST" });
      if (!res.ok) throw new Error(`Sweep failed (HTTP ${res.status})`);
      const json = await res.json();
      setSweepState({
        status: json.all_passed ? "success" : "error",
        message: `${json.passed_count}/${json.total} blueprint fixtures passed`,
        results: json.results,
        allPassed: json.all_passed,
      });
    } catch (err) {
      setSweepState({
        status: "error",
        message: errText(err),
        results: null,
        allPassed: null,
      });
    }
  }

  // ---------- custom journey ----------
  async function handleCustomCreated(newId) {
    const seq = ++requestSeq.current;
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/journey/${newId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (seq !== requestSeq.current) return;
      setIsDemo(false);
      if (window.location.pathname !== "/") window.history.pushState({}, "", "/");
      setData((prev) => ({ ...(prev || {}), ...json }));
      setNow(Date.now());
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(errText(err));
      lastActionRef.current = () => handleCustomCreated(newId);
    } finally {
      if (seq === requestSeq.current) setBusy(false);
    }
  }

  function handleRetry() {
    if (lastActionRef.current) lastActionRef.current();
    else loadInitial();
  }

  function jumpToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const status = data?.evaluation?.status || "UNCERTAIN";
  const pending = busy || recalculating;

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={isDark ? "night" : "day"}
        className="app-shell min-h-screen bg-[#F6F4EF] text-[#202C39]"
      >
        <Header
          status={status}
          isDemo={isDemo}
          onToggleDemo={toggleDemo}
          onJumpSection={jumpToSection}
          lang={lang}
          onToggleLang={toggleLang}
          isDark={isDark}
          onToggleTheme={() => setIsDark((v) => !v)}
        />

        <main
          className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 sm:px-8 sm:py-9"
          aria-busy={pending}
        >
          {error && (
            <div
              role="alert"
              className="editorial-card border-l-4 border-l-[#B84038] p-5"
            >
              <div className="font-display text-sm font-semibold text-[#B84038]">
                {t("app.errorTitle")}
              </div>
              <p className="mt-1 text-xs text-[#697581]">
                {t("app.errorBody")}{" "}
                <span className="mono opacity-80">({error})</span>
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 min-h-[44px] rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] px-4 py-2 text-xs font-medium text-[#202C39]"
              >
                {t("app.retry")}
              </button>
            </div>
          )}

          {pending && !loading && (
            <div
              role="status"
              className="mono flex items-center gap-2 text-[11px] tracking-wide text-[#9C4E36]"
            >
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#C65D3A]" />
              {t("app.recalculating")}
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
                  busy={pending}
                  healthMode={healthMode}
                  lang={lang}
                />
              )}

              <VerdictPanel evaluation={data.evaluation} lang={lang} />
              <RailwayRoute journey={data.journey} evaluation={data.evaluation} />

              {/* Split Leg 1 -> Leg 2 Train Selector + Destination + Buffer + Fog */}
              {!isDemo && leg1Trains.length > 0 && (
                <section className="rounded-xl border border-[#D9D3C7] bg-[#EDE8DE] p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#D8D1C4] pb-3">
                    <div>
                      <div className="font-mono text-[10px] font-bold tracking-[0.17em] text-[#9C4E36]">
                        {t("app.chooseTrains")}
                      </div>
                      <div className="mt-0.5 text-xs text-[#59665F]">{t("app.chooseSub")}</div>
                    </div>
                    <div className="hidden items-center gap-1.5 font-mono text-[10px] tracking-wide text-[#59665F] sm:flex">
                      <span>LEG 01</span>
                      <span className="h-px w-7 bg-[#C65D3A]" />
                      <span>TRANSFER</span>
                      <span className="h-px w-7 bg-[#C65D3A]" />
                      <span>LEG 02</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <TrainSelect
                      label={t("app.train1")}
                      trains={leg1Trains}
                      selectedId={selectedLeg1Id}
                      onSelect={handleSelectLeg1}
                      timeField="arr_min"
                      timeLabel="Arr"
                      disabled={pending}
                      lang={lang}
                    />

                    <div className="min-w-[150px]">
                      <label
                        htmlFor="onward-destination"
                        className="mb-1 block text-[11px] font-medium text-[#697581]"
                      >
                        {t("app.destination")}
                      </label>
                      <select
                        id="onward-destination"
                        aria-label={t("app.destinationAria")}
                        value={effectiveDest}
                        onChange={(e) => handleSelectDest(e.target.value)}
                        disabled={pending || destinations.length === 0}
                        className="min-h-[46px] w-full rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#202C39] focus:border-[#C65D3A] focus:outline-none"
                      >
                        {destinations.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.name} ({d.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <TrainSelect
                      label={t("app.train2", { code: selectedLeg1?.to_code || "CNB" })}
                      trains={availableLeg2}
                      selectedId={selectedLeg2Id}
                      onSelect={handleSelectLeg2}
                      timeField="dep_min"
                      timeLabel="Dep"
                      disabled={pending}
                      lang={lang}
                    />

                    <div className="min-w-[200px]">
                      <label
                        htmlFor="fog-profile"
                        className="mb-1 block text-[11px] font-medium text-[#697581]"
                      >
                        {t("app.fog")}
                      </label>
                      <select
                        id="fog-profile"
                        aria-label={t("app.fog")}
                        value={activeFogProfile}
                        onChange={(e) => handleSelectFogProfile(e.target.value)}
                        disabled={pending}
                        className="min-h-[46px] w-full rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-xs text-[#202C39] focus:border-[#C65D3A] focus:outline-none"
                      >
                        <option value="">{t("app.fogBaseline")}</option>
                        {Object.entries(fogProfiles).map(([k, p]) => (
                          <option key={k} value={k}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="min-w-[190px] flex-1">
                      <label
                        htmlFor="passenger-buffer"
                        className="mb-1 flex items-center justify-between text-[11px] font-medium text-[#697581]"
                      >
                        <span>{t("app.buffer")}</span>
                        <span className="mono text-[#202C39]">+{passengerBuffer} min</span>
                      </label>
                      <input
                        id="passenger-buffer"
                        type="range"
                        min="0"
                        max="30"
                        step="5"
                        value={passengerBuffer}
                        onChange={(e) => setPassengerBuffer(Number(e.target.value))}
                        onPointerUp={handleBufferCommit}
                        onTouchEnd={handleBufferCommit}
                        onKeyUp={handleBufferCommit}
                        onBlur={handleBufferCommit}
                        disabled={pending}
                        aria-valuetext={`${passengerBuffer} minutes`}
                        className="h-[46px] w-full cursor-pointer accent-[#C65D3A]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setModalOpen(true)}
                      disabled={pending}
                      className="inline-flex min-h-[46px] items-center gap-1.5 rounded-lg border border-[#E7E3DA] bg-white px-3.5 py-2 text-xs font-medium text-[#202C39] transition-colors hover:border-[#202C39]/40 disabled:opacity-60"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("app.customTrain")}
                    </button>
                  </div>
                </section>
              )}

              {/* Passenger Experience */}
              <RiskEvidence
                journey={data.journey}
                evaluation={data.evaluation}
                lang={lang}
                now={now}
              />
              <AlternativeCard
                journey={data.journey}
                evaluation={data.evaluation}
                lang={lang}
              />
              <NotificationList
                alerts={data.alerts || []}
                healthMode={healthMode}
                lang={lang}
              />
              <HowItWorks evaluation={data.evaluation} defaultOpen={false} lang={lang} />
            </>
          ) : null}

          <footer className="border-t border-[#D8D1C4] pt-6 text-xs leading-relaxed text-[#69736B]">
            {t("app.footer")}
          </footer>
        </main>

        <AddJourneyModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onCreated={handleCustomCreated}
          lang={lang}
        />
      </div>
    </MotionConfig>
  );
}
