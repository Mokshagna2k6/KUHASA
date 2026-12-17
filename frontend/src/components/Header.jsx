import React from "react";

const STATUS_DOT = {
  SAFE: "bg-[#26765A]",
  WATCH: "bg-[#D59A35]",
  ALERT: "bg-[#B84038]",
  UNCERTAIN: "bg-[#697581]",
};

export function Header({ status, isDemo, onToggleDemo, onJumpSection }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#28483E] bg-[#142D26] text-white shadow-[0_8px_30px_rgba(20,45,38,0.12)]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        {/* Brand Identity */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            if (isDemo) onToggleDemo(false);
          }}
          className="flex items-center gap-3 text-white"
        >
          <svg
            width="42"
            height="42"
            viewBox="0 0 42 42"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="1" y="1" width="40" height="40" rx="11" fill="#F3EBDD" />
            <path d="M10 30V13h22v17M14 34l4-4m10 4-4-4" stroke="#17382D" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 19h16M13 24h16" stroke="#C65D3A" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="16" cy="27" r="1.5" fill="#17382D" />
            <circle cx="26" cy="27" r="1.5" fill="#17382D" />
          </svg>
          <div>
            <div className="font-display text-[16px] font-bold tracking-[0.13em] text-[#FFFDF8]">
              KUHASA
            </div>
            <div className="text-[11px] tracking-wide text-[#BDD0C4]">WINTER RAIL INTELLIGENCE</div>
          </div>
        </a>

        {/* Navigation Links */}
        <nav className="hidden items-center gap-7 text-[13px] font-medium text-[#D6E0D8] md:flex">
          {!isDemo ? (
            <>
              <button
                onClick={() => onJumpSection("journey-hero")}
                className="transition-colors hover:text-white"
              >
                My Journey
              </button>
              <button
                onClick={() => onJumpSection("how-it-works")}
                className="transition-colors hover:text-white"
              >
                How It Works
              </button>
            </>
          ) : (
            <span className="font-mono text-xs text-[#F2B26A]">SCENARIO STUDIO / DEMO</span>
          )}
        </nav>

        {/* Right Controls: Connection Status & Mode Switch */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-md border border-white/20 bg-white/5 px-3 py-2 text-xs text-white sm:flex">
            <span className={`h-2.5 w-2.5 rounded-full ring-4 ring-white/10 ${STATUS_DOT[status] || STATUS_DOT.UNCERTAIN}`} />
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em]">DEMO SIGNAL · {status}</span>
          </div>

          <button
            onClick={() => onToggleDemo(!isDemo)}
            className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              isDemo
                ? "border-[#F3EBDD] bg-[#F3EBDD] text-[#17382D]"
                : "border-white/25 bg-transparent text-white hover:border-white/60 hover:bg-white/5"
            }`}
          >
            {isDemo ? "Passenger View" : "Demo Mode"}
          </button>
        </div>
      </div>
    </header>
  );
}
