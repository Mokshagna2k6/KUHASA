import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { apiFetch } from "../api.js";
import { translate } from "../utils/i18n.js";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AddJourneyModal({ open, onClose, onCreated, lang = "en" }) {
  const t = (key, vars) => translate(lang, key, vars);
  const [form, setForm] = useState({
    title: "Kanpur Overnight Link",
    origin_station: "CNB",
    origin_name: "Kanpur Central",
    transfer_station: "NDLS",
    transfer_name: "New Delhi",
    destination_station: "CDG",
    destination_name: "Chandigarh",
    leg1_train: "12451 Shram Shakti Exp",
    leg2_train: "12011 Kalka Shatabdi",
    leg1_arr_min: 350,
    leg2_dep_min: 460,
    min_transfer_mins: 15,
    passenger_buffer_mins: 5,
    leg1_delay_mean: 38,
    leg2_delay_mean: 0,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    setErr(null);
    const previouslyFocused = document.activeElement;
    const node = dialogRef.current;
    const first = node?.querySelector(FOCUSABLE);
    (first || node)?.focus();

    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = Array.from(node.querySelectorAll(FOCUSABLE)).filter(
        (el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true"
      );
      if (items.length === 0) {
        e.preventDefault();
        node.focus();
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === firstEl || document.activeElement === node)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const res = await apiFetch("/api/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          leg1_arr_min: Number(form.leg1_arr_min),
          leg2_dep_min: Number(form.leg2_dep_min),
          min_transfer_mins: Number(form.min_transfer_mins),
          passenger_buffer_mins: Number(form.passenger_buffer_mins),
          leg1_delay_mean: Number(form.leg1_delay_mean),
          leg2_delay_mean: Number(form.leg2_delay_mean),
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        const detail = Array.isArray(j.detail)
          ? j.detail.map((d) => d.msg || "Invalid value").join("; ")
          : j.detail;
        throw new Error(detail || `Request failed (${res.status})`);
      }
      const created = await res.json();
      onCreated(created.journey.journey_id);
      onClose();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "mt-1 min-h-[42px] w-full rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] px-3 py-2 text-sm text-[#202C39] focus:border-[#C65D3A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C65D3A]/35";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#202C39]/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-journey-title"
        tabIndex={-1}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#E7E3DA] bg-white p-6 shadow-lg focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
          <div>
            <h2 id="add-journey-title" className="font-display text-lg font-semibold text-[#202C39]">
              {t("modal.title")}
            </h2>
            <p className="text-xs text-[#697581]">{t("modal.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-lg p-2 text-[#697581] hover:bg-[#F6F4EF] hover:text-[#202C39]"
            aria-label={t("modal.close")}
          >
            <X className="mx-auto h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {err && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#B84038]/30 bg-[#B84038]/10 p-3 text-xs text-[#B84038]"
          >
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs text-[#697581]">
          <label className="block">
            {t("modal.journeyTitle")}
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              {t("modal.originCode")}
              <input
                className={inputCls}
                value={form.origin_station}
                onChange={(e) => setForm({ ...form, origin_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
            <label className="block">
              {t("modal.transferCode")}
              <input
                className={inputCls}
                value={form.transfer_station}
                onChange={(e) => setForm({ ...form, transfer_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
            <label className="block">
              {t("modal.destCode")}
              <input
                className={inputCls}
                value={form.destination_station}
                onChange={(e) => setForm({ ...form, destination_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              {t("modal.leg1Train")}
              <input
                className={inputCls}
                value={form.leg1_train}
                onChange={(e) => setForm({ ...form, leg1_train: e.target.value })}
                required
              />
            </label>
            <label className="block">
              {t("modal.leg2Train")}
              <input
                className={inputCls}
                value={form.leg2_train}
                onChange={(e) => setForm({ ...form, leg2_train: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              {t("modal.schedArr")}
              <input
                type="number"
                className={inputCls}
                value={form.leg1_arr_min}
                onChange={(e) => setForm({ ...form, leg1_arr_min: e.target.value })}
                required
              />
            </label>
            <label className="block">
              {t("modal.schedDep")}
              <input
                type="number"
                className={inputCls}
                value={form.leg2_dep_min}
                onChange={(e) => setForm({ ...form, leg2_dep_min: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block">
              {t("modal.transferBuf")}
              <input
                type="number"
                min="0"
                max="240"
                className={inputCls}
                value={form.min_transfer_mins}
                onChange={(e) => setForm({ ...form, min_transfer_mins: e.target.value })}
                required
              />
            </label>
            <label className="block">
              {t("modal.passengerBuf")}
              <input
                type="number"
                min="0"
                max="240"
                className={inputCls}
                value={form.passenger_buffer_mins}
                onChange={(e) => setForm({ ...form, passenger_buffer_mins: e.target.value })}
                required
              />
            </label>
            <label className="block">
              {t("modal.leg1Delay")}
              <input
                type="number"
                className={inputCls}
                value={form.leg1_delay_mean}
                onChange={(e) => setForm({ ...form, leg1_delay_mean: e.target.value })}
                required
              />
            </label>
            <label className="block">
              {t("modal.leg2Delay")}
              <input
                type="number"
                className={inputCls}
                value={form.leg2_delay_mean}
                onChange={(e) => setForm({ ...form, leg2_delay_mean: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#E7E3DA] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-[#E7E3DA] bg-white px-4 py-2 text-xs font-medium text-[#202C39]"
            >
              {t("modal.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-lg bg-[#202C39] px-5 py-2 text-xs font-medium text-white hover:bg-[#2d3d4f] disabled:opacity-60"
            >
              {saving ? t("modal.saving") : t("modal.submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
