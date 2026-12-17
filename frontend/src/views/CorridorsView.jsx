import React from "react";
import { ArrowRight, Bus, Compass, Plus, Train } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

export function CorridorsView({
  journeys,
  services,
  activeJourneyId,
  onSelectJourney,
  onOpenModal,
  activeEvaluation,
}) {
  const activeJourney =
    journeys.find((x) => x.journey.journey_id === activeJourneyId)?.journey || {};
  const p90Arr = activeEvaluation?.risk
    ? (activeJourney.leg1_arr_min ?? 190) +
      activeEvaluation.risk.p90_leg1_delay_mins +
      (activeJourney.min_transfer_mins ?? 12) +
      (activeJourney.passenger_buffer_mins || 0)
    : null;

  return (
    <div className="view-stack">
      <section className="card">
        <div className="card-header">
          <div className="card-label">
            <Compass size={13} /> Tracked North Indian Winter Fog Corridors ({journeys.length})
          </div>
          <button className="btn btn-primary" style={{ flex: "0 0 auto" }} onClick={onOpenModal}>
            <Plus size={14} /> Track Custom Journey
          </button>
        </div>

        <div className="corridor-cards">
          {journeys.map(({ journey, evaluation }) => {
            const st = evaluation?.status || "UNCERTAIN";
            const isActive = journey.journey_id === activeJourneyId;
            return (
              <div
                key={journey.journey_id}
                className={`corridor-item ${isActive ? "active" : ""}`}
                onClick={() => onSelectJourney(journey.journey_id)}
              >
                <div className="corridor-item-top">
                  <div>
                    <div className="corridor-item-title">{journey.title}</div>
                    <div className="corridor-item-route">
                      <span className="station-code">{journey.origin_station}</span>
                      <ArrowRight size={12} />
                      <span className="station-code">{journey.transfer_station}</span>
                      <ArrowRight size={12} />
                      <span className="station-code">{journey.destination_station}</span>
                      <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        • {journey.leg1_train}
                      </span>
                    </div>
                  </div>
                  <span className={`status-pill pill-${st}`}>{st}</span>
                </div>

                <div className="corridor-item-meta mono">
                  <span>
                    Risk:{" "}
                    {evaluation?.risk ? `${evaluation.risk.risk_percentage.toFixed(1)}%` : "N/A"}
                  </span>
                  <span>
                    Slack:{" "}
                    {evaluation?.risk ? `${evaluation.risk.expected_slack_mins}m` : "N/A"}
                  </span>
                  <span>
                    D1 +{journey.leg1_delay_mean}m / D2 +{journey.leg2_delay_mean}m
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-label">
            <Train size={13} /> Seeded Kanpur Central (CNB) Fallback Timetable
          </div>
          <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {p90Arr ? `P90 + Buffer Gate: >= ${formatMinsToClock(p90Arr)}` : "Active Journey Gate"}
          </span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mode</th>
                <th>Service Label</th>
                <th>Departure</th>
                <th>P90 Gate Eligibility</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s, idx) => {
                const eligible = p90Arr ? s.dep_min >= p90Arr : true;
                return (
                  <tr key={idx}>
                    <td>
                      <span className="pill">
                        {s.mode === "bus" ? <Bus size={12} /> : <Train size={12} />}{" "}
                        {s.mode.toUpperCase()}
                      </span>
                    </td>
                    <td>{s.label}</td>
                    <td className="mono">{formatMinsToClock(s.dep_min)}</td>
                    <td>
                      <span className={`mono ${eligible ? "text-safe" : "text-alert"}`}>
                        {eligible ? "ELIGIBLE (>= P90)" : "TOO EARLY (< P90)"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
