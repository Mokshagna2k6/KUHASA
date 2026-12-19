import React from "react";
import { formatEpochTime } from "../utils/format.js";

export function NotificationList({ alerts, healthMode = "local" }) {
  const dispatchedCount = alerts.filter((a) => a.sns_dispatched).length;
  const awsMode = healthMode === "aws";

  return (
    <section className="rail-section p-5 sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E3DA] pb-3">
        <div>
          <div className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.16em] text-[#9C4E36]">
            03 / JOURNEY UPDATES
          </div>
          <h2 className="font-display text-base font-semibold text-[#17382D]">
            Alerts about your connection
          </h2>
          <p className="text-xs text-[#59665F]">
            We only notify when the connection status changes.
          </p>
        </div>
        <span className="mono text-[10px] text-[#697581]">
          {alerts.length} status changes · {dispatchedCount}{" "}
          {awsMode ? "dispatched to SNS" : "logged locally (not delivered)"}
        </span>
      </div>

      {alerts.length === 0 ? (
        <p className="text-sm text-[#697581]">
          No alert transitions recorded yet. Repeated evaluations in the same state are
          deduplicated.
        </p>
      ) : (
        <div className="divide-y divide-[#E7E3DA]">
          {alerts.slice(0, 6).map((a, idx) => (
            <div
              key={a.SK || idx}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="mono text-[#697581]">{formatEpochTime(a.evaluated_at)}</span>
                <span className="rounded-sm bg-[#EDE8DE] px-2 py-1 font-mono font-semibold text-[#17382D]">{a.status}</span>
                <span className="mono text-[#697581]">
                  {a.risk ? `${a.risk.risk_percentage}% chance of missing` : "Not enough recent train data"}
                </span>
              </div>
              <span
                className={`mono rounded px-2 py-0.5 text-[11px] ${
                  a.sns_dispatched
                    ? "bg-[#26765A]/10 text-[#26765A]"
                    : "bg-[#EDE8DE] text-[#697581]"
                }`}
              >
                {a.sns_dispatched
                  ? awsMode
                    ? "Dispatched to SNS"
                    : "Logged locally"
                  : "No new alert"}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
