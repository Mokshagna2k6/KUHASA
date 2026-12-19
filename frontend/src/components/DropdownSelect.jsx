import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Custom accessible listbox dropdown.
 *
 * Native <select> popups do not open reliably in every embedded browser or
 * OS webview, so destination and fog pickers use this component instead.
 * Follows the WAI-ARIA select-only combobox pattern: focus stays on the
 * trigger button and aria-activedescendant tracks the highlighted option.
 */
export function DropdownSelect({
  id,
  value,
  options = [],
  onChange,
  disabled = false,
  ariaLabel,
  placeholder = "",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const typeaheadRef = useRef({ text: "", at: 0 });
  const generatedId = useId();

  const baseId = id || `dropdown-${generatedId}`;
  const listboxId = `${baseId}-listbox`;
  const optionId = (index) => `${baseId}-option-${index}`;

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;
  const optionCount = options.length;

  function openMenu(index) {
    if (disabled || optionCount === 0) return;
    const safe = index >= 0 && index < optionCount ? index : 0;
    setOpen(true);
    setActiveIndex(safe);
  }

  function closeMenu(restoreFocus = false) {
    setOpen(false);
    setActiveIndex(-1);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function commit(index) {
    const option = options[index];
    if (!option) return;
    closeMenu(true);
    if (option.value !== value) onChange?.(option.value);
  }

  // Close if the control becomes disabled or its options disappear.
  useEffect(() => {
    if (open && (disabled || optionCount === 0)) {
      setOpen(false);
      setActiveIndex(-1);
    }
  }, [open, disabled, optionCount]);

  // Dismiss on outside pointer press.
  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [open]);

  // Keep the highlighted option visible in long lists.
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const el = document.getElementById(optionId(activeIndex));
    el?.scrollIntoView?.({ block: "nearest" });
    // optionId is derived from baseId which is stable for the component's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex]);

  function moveActive(delta) {
    setActiveIndex((current) => {
      const start = current < 0 ? (selectedIndex >= 0 ? selectedIndex : 0) : current;
      return (start + delta + optionCount) % optionCount;
    });
  }

  function handleTypeahead(char) {
    const now = Date.now();
    const prev = typeaheadRef.current;
    const text = (now - prev.at < 700 ? prev.text : "") + char.toLowerCase();
    typeaheadRef.current = { text, at: now };

    const startFrom = open && activeIndex >= 0 ? activeIndex + 1 : 0;
    for (let step = 0; step < optionCount; step += 1) {
      const idx = (startFrom + step) % optionCount;
      if (String(options[idx].label).toLowerCase().startsWith(text)) {
        if (open) setActiveIndex(idx);
        else if (idx !== selectedIndex) onChange?.(options[idx].value);
        return;
      }
    }
  }

  function handleKeyDown(e) {
    if (disabled) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu(selectedIndex >= 0 ? selectedIndex : 0);
        return;
      }
      if (e.key.length === 1) handleTypeahead(e.key);
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(optionCount - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        commit(activeIndex >= 0 ? activeIndex : Math.max(0, selectedIndex));
        break;
      case "Escape":
        // Don't let Escape bubble up and close an enclosing dialog.
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
        break;
      case "Tab":
        closeMenu(false);
        break;
      default:
        if (e.key.length === 1) {
          e.preventDefault();
          handleTypeahead(e.key);
        }
        break;
    }
  }

  function handleClick() {
    if (open) closeMenu(false);
    else openMenu(selectedIndex >= 0 ? selectedIndex : 0);
  }

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        ref={buttonRef}
        id={baseId}
        type="button"
        disabled={disabled || optionCount === 0}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className="flex min-h-[46px] w-full items-center justify-between gap-2 rounded-lg border border-[#E7E3DA] bg-white px-3 py-2 text-left text-xs text-[#202C39] transition-colors hover:border-[#C65D3A] focus:border-[#C65D3A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C65D3A]/40 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#697581] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-1.5 w-max min-w-full max-w-[min(340px,85vw)] overflow-hidden rounded-lg border border-[#D7D0C4] bg-[#FFFDF8] shadow-[0_16px_36px_rgba(23,56,45,0.2)]">
          <ul
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            tabIndex={-1}
            className="max-h-[260px] overflow-y-auto py-1 focus:outline-none"
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;
              const isActive = index === activeIndex;
              return (
                <li
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={isSelected}
                  data-active={isActive ? "true" : undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commit(index)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left text-xs text-[#202C39] ${
                    isActive || isSelected ? "bg-[#F3EBDD]" : ""
                  } ${isSelected ? "font-semibold" : ""}`}
                >
                  <span>{option.label}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#9C4E36]" aria-hidden="true" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
