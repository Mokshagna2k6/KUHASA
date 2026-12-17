import React from "react";
import { formatEpochTime } from "../utils/format.js";

export function NotificationList({ alerts, snsLog }) {
  return (
    <section className="editorial-card p-6 sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E3DA] pb-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#202C39]">
            Notification history
          </h2>
          <p className="text-xs text-[#697581]">
            Recorded status transitions and AWS SNS alert deduplication state
          </p>
        </div>
        <span className="mono text-xs text-[#697581]">
          {alerts.length} transitions • {snsLog.length} SNS dispatched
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
                <span className="mono font-medium text-[#202C39]">{a.status}</span>
                <span className="mono text-[#697581]">
                  {a.risk ? `${a.risk.risk_percentage}% miss risk` : "Data-quality gate"}
                </span>
              </div>
              <span
                className={`mono rounded px-2 py-0.5 text-[11px] ${
                  a.sns_dispatched
                    ? "bg-[#26765A]/10 text-[#26765A]"
                    : "bg-[#F6F4EF] text-[#697581]"
                }`}
              >
                {a.sns_dispatched ? "dispatched" : "deduplicated / none"}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
