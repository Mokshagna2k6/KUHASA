import React from "react";

const STATUS_DOT = {
  SAFE: "bg-[#26765A]",
  WATCH: "bg-[#D59A35]",
  ALERT: "bg-[#B84038]",
  UNCERTAIN: "bg-[#697581]",
};

export function Header({ status, isDemo, onToggleDemo, onJumpSection }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E3DA] bg-[#F6F4EF]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        {/* Brand Identity */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            if (isDemo) onToggleDemo(false);
          }}
          className="flex items-center gap-3 text-[#202C39]"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="1" y="1" width="26" height="26" rx="6" fill="#FFFFFF" stroke="#E7E3DA" />
            <path
              d="M7 18.5C9.5 18.5 11 14 14 14C17 14 18.5 9.5 21 9.5"
              stroke="#C65D3A"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="7" cy="18.5" r="2" fill="#202C39" />
            <circle cx="14" cy="14" r="2.2" fill="#C65D3A" />
            <circle cx="21" cy="9.5" r="2" fill="#202C39" />
          </svg>
          <div>
            <div className="font-display text-[15px] font-semibold tracking-tight text-[#202C39]">
              KUHASA
            </div>
            <div className="text-[11px] text-[#697581]">Winter Journey Intelligence</div>
          </div>
        </a>

        {/* Navigation Links */}
        <nav className="hidden items-center gap-6 text-[13px] font-medium text-[#697581] md:flex">
          {!isDemo ? (
            <>
              <button
                onClick={() => onJumpSection("journey-hero")}
                className="transition-colors hover:text-[#202C39]"
              >
                My Journey
              </button>
              <button
                onClick={() => onJumpSection("how-it-works")}
                className="transition-colors hover:text-[#202C39]"
              >
                How It Works
              </button>
            </>
          ) : (
            <span className="font-mono text-xs text-[#C65D3A]">Scenario Studio (/demo)</span>
          )}
        </nav>

        {/* Right Controls: Connection Status & Mode Switch */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-[#E7E3DA] bg-white px-3 py-1.5 text-xs text-[#202C39] sm:flex">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT[status] || STATUS_DOT.UNCERTAIN}`} />
            <span className="font-mono text-[11px] font-medium">{status}</span>
          </div>

          <button
            onClick={() => onToggleDemo(!isDemo)}
            className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              isDemo
                ? "border-[#202C39] bg-[#202C39] text-white"
                : "border-[#E7E3DA] bg-white text-[#202C39] hover:border-[#202C39]/40"
            }`}
          >
            {isDemo ? "Passenger View" : "Demo Mode"}
          </button>
        </div>
      </div>
    </header>
  );
}
