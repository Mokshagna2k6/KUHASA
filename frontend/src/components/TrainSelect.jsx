import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, TrainFront } from "lucide-react";
import { formatMinsToClock } from "../utils/format.js";
import { translate } from "../utils/i18n.js";
import { trainName } from "../utils/trainNames.js";
import { stationName } from "../utils/stations.js";

export function TrainSelect({
  label,
  trains,
  selectedId,
  onSelect,
  timeField = "arr_min",
  timeLabel = "Arr",
  disabled = false,
  lang = "en",
}) {
  const t = (key, vars) => translate(lang, key, vars);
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

  const selected = trains.find((train) => train.id === selectedId) || trains[0];

  const filtered = trains.filter((train) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      train.train.toLowerCase().includes(q) ||
      trainName(train.train, lang).toLowerCase().includes(q) ||
      train.from_code.toLowerCase().includes(q) ||
      train.to_code.toLowerCase().includes(q) ||
      train.from_name.toLowerCase().includes(q) ||
      train.to_name.toLowerCase().includes(q)
    );
  });

  const ageLabel = (train) =>
    train.age === null || train.age === undefined
      ? ""
      : t("select.age", { age: Math.round(Number(train.age) * 10) / 10 });

  return (
    <div ref={containerRef} className="relative min-w-[230px] flex-1">
      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.09em] text-[#59665F]">
        <TrainFront className="h-3.5 w-3.5 text-[#C65D3A]" /> {label}
      </div>
      <button
        type="button"
        disabled={disabled || trains.length === 0}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          setQuery("");
          setOpen((v) => !v);
        }}
        className="flex min-h-[52px] w-full items-center justify-between gap-2 rounded-md border border-[#D7D0C4] bg-[#FFFDF8] px-3 py-2 text-left text-xs text-[#17382D] transition-colors hover:border-[#C65D3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C65D3A]/40 disabled:opacity-50"
      >
        {selected ? (
          <div className="min-w-0">
            <div className="truncate font-semibold text-[#17382D]">{trainName(selected.train, lang)}</div>
            <div className="mono mt-0.5 text-[10px] text-[#69736B]">
              {selected.from_code} → {selected.to_code} • {timeLabel}{" "}
              {formatMinsToClock(selected[timeField])}
              {ageLabel(selected) ? ` • ${ageLabel(selected)}` : ""}
            </div>
          </div>
        ) : (
          <span className="text-[#697581]">{t("select.noOnward")}</span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-[#697581]" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-md border border-[#D7D0C4] bg-[#FFFDF8] shadow-[0_16px_36px_rgba(23,56,45,0.2)]">
          {/* Pinned Search Input */}
          <div className="flex items-center gap-2 border-b border-[#28483E] bg-[#17382D] px-3 py-2.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#F1B98F]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("select.search")}
              className="w-full bg-transparent text-xs text-white placeholder-[#BDCCC1] focus:outline-none"
            />
          </div>

          {/* Scrollable List (~5 items visible, scroll for rest) */}
          <div role="listbox" className="max-h-[260px] divide-y divide-[#E7E3DA] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#697581]">
                {t("select.noMatch")}
              </div>
            ) : (
              filtered.map((train) => {
                const isSel = train.id === selected?.id;
                return (
                  <button
                    key={train.id}
                    type="button"
                    role="option"
                    aria-selected={isSel}
                    onClick={() => {
                      onSelect(train);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors ${
                      isSel ? "bg-[#F3EBDD] font-medium" : "hover:bg-[#F3EBDD]/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#17382D]">{trainName(train.train, lang)}</div>
                      <div className="mono mt-0.5 text-[10px] text-[#69736B]">
                        {train.from_code} ({stationName(train.from_code, train.from_name, lang)}) → {train.to_code} ({stationName(train.to_code, train.to_name, lang)})
                      </div>
                    </div>
                    <span className="mono shrink-0 text-right text-[11px] text-[#697581]">
                      <span className="block">
                        {timeLabel} {formatMinsToClock(train[timeField])}
                      </span>
                      {ageLabel(train) && (
                        <span className="block text-[10px] text-[#9C4E36]">{ageLabel(train)}</span>
                      )}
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
