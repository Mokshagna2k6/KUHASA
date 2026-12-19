import React from "react";

/**
 * Last-resort UI safety net: a render error in one widget should show a
 * recoverable message rather than a blank page.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (typeof console !== "undefined") {
      console.error("KUHASA UI error", error, info);
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-xl p-8">
          <div className="editorial-card border-l-4 border-l-[#B84038] p-6">
            <h1 className="font-display text-lg font-semibold text-[#B84038]">
              Something went wrong while rendering this page.
            </h1>
            <p className="mt-2 text-sm text-[#697581]">
              Reload to start a fresh session. No journey data was changed.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 min-h-[44px] rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] px-4 py-2 text-xs font-medium text-[#202C39]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
