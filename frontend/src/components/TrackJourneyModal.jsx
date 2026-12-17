import React, { useState } from "react";
import { X } from "lucide-react";

export function TrackJourneyModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: "Kanpur Overnight Link (Custom)",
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
    leg1_delay_mean: 40,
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
      const res = await fetch("/api/journeys", {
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
        throw new Error(j.detail || `Error ${res.status}`);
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

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div className="card-label">Track Custom Two-Train Connection</div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {err && <div className="verdict-banner ALERT">{err}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <label className="field">
            <span>Journey Title</span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>

          <div className="form-row-3">
            <label className="field">
              <span>Origin Code</span>
              <input
                value={form.origin_station}
                onChange={(e) => setForm({ ...form, origin_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
            <label className="field">
              <span>Transfer Code</span>
              <input
                value={form.transfer_station}
                onChange={(e) => setForm({ ...form, transfer_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
            <label className="field">
              <span>Dest Code</span>
              <input
                value={form.destination_station}
                onChange={(e) => setForm({ ...form, destination_station: e.target.value })}
                maxLength={5}
                required
              />
            </label>
          </div>

          <div className="form-row-2">
            <label className="field">
              <span>Leg 1 Train</span>
              <input
                value={form.leg1_train}
                onChange={(e) => setForm({ ...form, leg1_train: e.target.value })}
                required
              />
            </label>
            <label className="field">
              <span>Leg 2 Train</span>
              <input
                value={form.leg2_train}
                onChange={(e) => setForm({ ...form, leg2_train: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="form-row-2">
            <label className="field">
              <span>Leg 1 Arrival (mins from 00:00)</span>
              <input
                type="number"
                value={form.leg1_arr_min}
                onChange={(e) => setForm({ ...form, leg1_arr_min: e.target.value })}
                required
              />
            </label>
            <label className="field">
              <span>Leg 2 Departure (mins from 00:00)</span>
              <input
                type="number"
                value={form.leg2_dep_min}
                onChange={(e) => setForm({ ...form, leg2_dep_min: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="form-row-3">
            <label className="field">
              <span>Min Buffer (m)</span>
              <input
                type="number"
                value={form.min_transfer_mins}
                onChange={(e) => setForm({ ...form, min_transfer_mins: e.target.value })}
                required
              />
            </label>
            <label className="field">
              <span>Leg 1 Delay (m)</span>
              <input
                type="number"
                value={form.leg1_delay_mean}
                onChange={(e) => setForm({ ...form, leg1_delay_mean: e.target.value })}
                required
              />
            </label>
            <label className="field">
              <span>Leg 2 Delay (m)</span>
              <input
                type="number"
                value={form.leg2_delay_mean}
                onChange={(e) => setForm({ ...form, leg2_delay_mean: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="btn-row">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Evaluating…" : "Track & Evaluate"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
