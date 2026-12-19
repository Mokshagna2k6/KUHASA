import React, { useState } from "react";
import { X } from "lucide-react";
import { apiFetch } from "../api.js";

export function AddJourneyModal({ open, onClose, onCreated }) {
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
        throw new Error(j.detail || `Request failed (${res.status})`);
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
    "mt-1 w-full rounded-lg border border-[#E7E3DA] bg-[#F6F4EF] px-3 py-2 text-sm text-[#202C39] focus:border-[#C65D3A] focus:outline-none";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202C39]/40 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#E7E3DA] bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7E3DA] pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#202C39]">
              Track another connection
            </h2>
            <p className="text-xs text-[#697581]">
              Add a two-train journey to evaluate transfer risk
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-[#697581] hover:bg-[#F6F4EF] hover:text-[#202C39]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {err && (
          <div className="mt-4 rounded-lg border border-[#B84038]/30 bg-[#B84038]/10 p-3 text-xs text-[#B84038]">
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs text-[#697581]">
          <label className="block">
            Journey title
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              Origin code
              <input
                className={inputCls}
                value={form.origin_station}
                onChange={(e) => setForm({ ...form, origin_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
            <label className="block">
              Transfer code
              <input
                className={inputCls}
                value={form.transfer_station}
                onChange={(e) => setForm({ ...form, transfer_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
            <label className="block">
              Dest code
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
              Incoming train
              <input
                className={inputCls}
                value={form.leg1_train}
                onChange={(e) => setForm({ ...form, leg1_train: e.target.value })}
                required
              />
            </label>
            <label className="block">
              Onward train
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
              Sched arrival (mins from 00:00)
              <input
                type="number"
                className={inputCls}
                value={form.leg1_arr_min}
                onChange={(e) => setForm({ ...form, leg1_arr_min: e.target.value })}
                required
              />
            </label>
            <label className="block">
              Sched onward dep (mins from 00:00)
              <input
                type="number"
                className={inputCls}
                value={form.leg2_dep_min}
                onChange={(e) => setForm({ ...form, leg2_dep_min: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              Transfer buffer (m)
              <input
                type="number"
                className={inputCls}
                value={form.min_transfer_mins}
                onChange={(e) => setForm({ ...form, min_transfer_mins: e.target.value })}
                required
              />
            </label>
            <label className="block">
              Leg 1 delay (m)
              <input
                type="number"
                className={inputCls}
                value={form.leg1_delay_mean}
                onChange={(e) => setForm({ ...form, leg1_delay_mean: e.target.value })}
                required
              />
            </label>
            <label className="block">
              Leg 2 delay (m)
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-lg bg-[#202C39] px-5 py-2 text-xs font-medium text-white hover:bg-[#2d3d4f] disabled:opacity-60"
            >
              {saving ? "Evaluating…" : "Track & evaluate"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
