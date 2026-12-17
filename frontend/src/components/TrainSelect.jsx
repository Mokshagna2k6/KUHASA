import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";

export function TrainSelect({
  label,
  trains,
  selectedId,
  onSelect,
  timeField = "arr_min",
  timeLabel = "Arr",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected = trains.find((t) => t.id === selectedId) || trains[0];

  const filtered = trains.filter((t) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      t.train.toLowerCase().includes(q) ||
      t.from_code.toLowerCase().includes(q) ||
      t.to_code.toLowerCase().includes(q) ||
      t.from_name.toLowerCase().includes(q) ||
      t.to_name.toLowerCase().includes(q)
    );
  });

  return (
    <div ref={containerRef} className="relative flex-1 min-w-[230px]">
      <div className="mb-1 text-[11px] font-medium text-[#697581]">{label}</div>
      <button
        type="button"
        disabled={disabled || trains.length === 0}
        onClick={() => {
          setQuery("");
          setOpen((v) => !v);
        }}
        className="flex min-h-[46px] w-full items-center justify-between gap-2 rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] px-3 py-2 text-left text-xs text-[#202C39] transition-colors hover:border-[#202C39]/40 disabled:opacity-50"
      >
        {selected ? (
          <div className="min-w-0">
            <div className="truncate font-medium text-[#202C39]">{selected.train}</div>
            <div className="mono text-[11px] text-[#697581]">
              {selected.from_code} → {selected.to_code} • {timeLabel}{" "}
              {formatMinsToClock(selected[timeField])}
            </div>
          </div>
        ) : (
          <span className="text-[#697581]">No onward trains available</span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-[#697581]" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-lg border border-[#E7E3DA] bg-white shadow-lg">
          {/* Pinned Search Input */}
          <div className="flex items-center gap-2 border-b border-[#E7E3DA] bg-[#F6F4EF]/60 px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#697581]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search train or station…"
              className="w-full bg-transparent text-xs text-[#202C39] placeholder-[#697581] focus:outline-none"
            />
          </div>

          {/* Scrollable List (~5 items visible, scroll for rest) */}
          <div className="max-h-[245px] divide-y divide-[#E7E3DA]/60 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#697581]">
                No matching trains
              </div>
            ) : (
              filtered.map((t) => {
                const isSel = t.id === selected?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelect(t);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors ${
                      isSel ? "bg-[#F6F4EF] font-medium" : "hover:bg-[#F6F4EF]/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[#202C39]">{t.train}</div>
                      <div className="mono text-[11px] text-[#697581]">
                        {t.from_code} ({t.from_name}) → {t.to_code} ({t.to_name})
                      </div>
                    </div>
                    <span className="mono shrink-0 text-[11px] text-[#697581]">
                      {timeLabel} {formatMinsToClock(t[timeField])}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
