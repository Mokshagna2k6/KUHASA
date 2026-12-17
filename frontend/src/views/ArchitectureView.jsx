import React from "react";
import { ArrowRight, Cpu, Database, Lock, MessageSquare, Radio, Server } from "lucide-react";

const PIPELINE = [
  {
    icon: Radio,
    title: "1. EventBridge & Telemetry",
    sub: "5-min scheduled evaluation + simulated two-leg delay & age inputs",
  },
  {
    icon: Cpu,
    title: "2. Risk & Data Quality",
    sub: "Python engine computes Independent-Normal P(miss) and widens σ with age",
  },
  {
    icon: Lock,
    title: "3. Cedar Safety Gate",
    sub: "Deterministic cedarpy policies forbid unsafe or stale-moderate connections",
  },
  {
    icon: MessageSquare,
    title: "4. Bedrock Nova Lite",
    sub: "Explains calculated facts only (never alters risk, policy, or fallbacks)",
  },
  {
    icon: Database,
    title: "5. DynamoDB & SNS",
    sub: "Transition-only ALERT# history + conditional-update SNS deduplication",
  },
];

export function ArchitectureView() {
  return (
    <div className="view-stack">
      <section className="card">
        <div className="card-header">
          <div className="card-label">
            <Server size={13} /> KUHASA Serverless AWS Architecture
          </div>
          <span className="pill">CDK • Lambda Container • Amplify</span>
        </div>

        <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 16 }}>
          <strong>Core Thesis:</strong> The risk engine calculates. Cedar enforces policy. Amazon
          Bedrock explains the calculated facts; it never decides.
        </p>

        <div className="arch-grid">
          {PIPELINE.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="arch-step">
                <div className="arch-icon">
                  <Icon size={18} />
                </div>
                <div className="arch-title">{p.title}</div>
                <div className="arch-sub">{p.sub}</div>
                {idx < PIPELINE.length - 1 && (
                  <span className="arch-arrow">
                    <ArrowRight size={14} />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-label">Required Model &amp; Data Honesty Disclosures</div>
        </div>
        <div className="honesty-grid">
          <div className="honesty-item">
            <strong>1. Simulated Data Only</strong>
            <p>
              All timetables, train numbers, delays, and fallback options are seeded fixtures. No
              live IRCTC, NTES, or IMD integration is claimed, and no seat availability is implied.
            </p>
          </div>
          <div className="honesty-item">
            <strong>2. Demo Assumptions</strong>
            <p>
              Thresholds (35% WATCH, 45% Cedar DENY, 60m hard stale limit) and SD growth (base_sd =
              8.0m + 0.25m/min) are demo parameters, not calibrated railway standards.
            </p>
          </div>
          <div className="honesty-item">
            <strong>3. Positive Fog Correlation Caveat</strong>
            <p>
              Winter fog typically delays both incoming and onward trains together. Positive
              correlation shrinks Var(D1 − D2) and pushes true miss probabilities further from 50% in
              either direction.
            </p>
          </div>
          <div className="honesty-item">
            <strong>4. Strict AI Boundary</strong>
            <p>
              Amazon Bedrock (amazon.nova-lite-v1:0) generates 2–3 sentence passenger explanations
              from the verified JSON output, with a mandatory deterministic template fallback.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
