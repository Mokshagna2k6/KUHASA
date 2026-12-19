import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import App from "../App.jsx";

const NOW = 1700000000;

const SAFE_EVALUATION = {
  journey_id: "demo-1",
  status: "SAFE",
  risk: {
    risk_percentage: 2.8,
    expected_slack_mins: 27.2,
    expected_delay_difference_mins: 10,
    uncertainty_sd_mins: 8.2,
    slack_mins: 33,
    independent_risk_percentage: 2.8,
    delay_correlation: 0,
  },
  data_quality: {
    usable: true,
    leg1_age_mins: 2,
    leg2_age_mins: 2,
    leg1_band: "FRESH",
    leg2_band: "FRESH",
    max_leg_stale_mins: 2,
    reasons: [],
  },
  cedar: { allowed: true, reasons: [] },
  fallback: null,
  explanation: "Connection status: SAFE. Confirm with station staff.",
  explanation_source: "template",
  evaluated_at: NOW,
  sns_dispatched: false,
};

const PATCHY_EVALUATION = {
  ...SAFE_EVALUATION,
  status: "ALERT",
  risk: {
    ...SAFE_EVALUATION.risk,
    risk_percentage: 44.3,
    expected_slack_mins: 3,
    uncertainty_sd_mins: 11.4,
  },
  data_quality: {
    ...SAFE_EVALUATION.data_quality,
    leg1_age_mins: 45,
    leg1_band: "STALE",
    max_leg_stale_mins: 45,
  },
  cedar: { allowed: false, reasons: ["stale-data-moderate-risk"] },
  explanation: "Connection status: ALERT. Confirm with station staff.",
};

const JOURNEY = {
  journey_id: "demo-1",
  title: "Varanasi to Delhi via Kanpur",
  origin_name: "Varanasi Jn",
  origin_station: "BSB",
  destination_name: "New Delhi",
  destination_station: "NDLS",
  transfer_name: "Kanpur Central",
  transfer_station: "CNB",
  leg1_train: "12559 Shiv Ganga Exp",
  leg2_train: "12301 Howrah Rajdhani",
  leg1_arr_min: 190,
  leg2_dep_min: 235,
  min_transfer_mins: 12,
  passenger_buffer_mins: 0,
  leg1_delay_mean: 10,
  leg2_delay_mean: 0,
  active_fixture: "safe",
};

const SAFE_DATA = {
  journey: JOURNEY,
  evaluation: SAFE_EVALUATION,
  alerts: [],
  services: [],
  fixtures: {},
  sns_log: [],
};

let calls;
let sessionId;

function jsonRes(body) {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: async () => body,
  });
}

function mockFetch(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  let parsedBody = null;
  if (options.body) {
    try {
      parsedBody = JSON.parse(options.body);
    } catch {
      parsedBody = null;
    }
  }
  calls.push({ url, method, body: parsedBody });
  const sid = url.match(/^\/api\/journey\/(demo-[a-z0-9]{6,32})\/reset$/);
  if (sid) {
    sessionId = sid[1];
    return jsonRes({
      ...SAFE_DATA,
      journey: { ...JOURNEY, journey_id: sid[1], active_fixture: "safe" },
      evaluation: { ...SAFE_EVALUATION, journey_id: sid[1] },
      session_id: sid[1],
    });
  }
  const fx = url.match(/^\/api\/journey\/(demo-[a-z0-9]{6,32})\/fixture\/([a-z_]+)$/);
  if (fx) {
    const isPatchy = fx[2] === "patchy";
    return jsonRes({
      fixture: fx[2],
      journey: { ...JOURNEY, journey_id: fx[1], active_fixture: fx[2] },
      evaluation: isPatchy
        ? { ...PATCHY_EVALUATION, journey_id: fx[1] }
        : { ...SAFE_EVALUATION, journey_id: fx[1] },
      alerts: [],
      sns_log: [],
    });
  }
  if (url === "/api/journey/demo-1") return jsonRes(SAFE_DATA);
  if (url === "/api/health") return jsonRes({ ok: true, mode: "local" });
  if (url === "/api/trains") {
    return jsonRes({
      leg1_trains: [
        {
          id: "l1-12559",
          train: "12559 Shiv Ganga Exp",
          from_code: "BSB",
          from_name: "Varanasi Jn",
          to_code: "CNB",
          to_name: "Kanpur Central",
          arr_min: 190,
          delay: 10,
          age: 2,
        },
      ],
      leg2_trains: [
        {
          id: "l2-12301",
          train: "12301 Howrah Rajdhani",
          from_code: "CNB",
          from_name: "Kanpur Central",
          to_code: "NDLS",
          to_name: "New Delhi",
          dep_min: 235,
          delay: 0,
          age: 2,
          min_buf: 12,
        },
        {
          id: "l2-14163",
          train: "14163 Sangam Link",
          from_code: "CNB",
          from_name: "Kanpur Central",
          to_code: "AGC",
          to_name: "Agra Cantt",
          dep_min: 220,
          delay: 0,
          age: 2,
          min_buf: 12,
        },
      ],
      fog_profiles: {
        dense_night: { label: "03:00 IST — Dense Winter Fog" },
      },
    });
  }
  if (url === "/api/pair/evaluate") {
    const body = parsedBody || {};
    const isAgc = body.leg2_id === "l2-14163";
    const isFog = body.fog_profile === "dense_night";
    const isBuffer = (body.passenger_buffer_mins || 0) >= 10;
    return jsonRes({
      journey: {
        ...JOURNEY,
        destination_station: isAgc ? "AGC" : "NDLS",
        destination_name: isAgc ? "Agra Cantt" : "New Delhi",
        leg2_train: isAgc ? "14163 Sangam Link" : "12301 Howrah Rajdhani",
        leg2_dep_min: isAgc ? 220 : 235,
        passenger_buffer_mins: body.passenger_buffer_mins || 0,
        fog_profile: body.fog_profile || null,
      },
      evaluation: {
        ...SAFE_EVALUATION,
        status: isBuffer ? "ALERT" : isAgc || isFog ? "WATCH" : "SAFE",
        risk: {
          ...SAFE_EVALUATION.risk,
          risk_percentage: isBuffer ? 51.2 : isFog ? 38.5 : isAgc ? 40.1 : 2.8,
        },
        fallback: isBuffer
          ? {
              label: "Next Delhi-bound express, 04:40 (simulated)",
              dep_min: 280,
              mode: "train",
              required_earliest_dep_min: 242.2,
            }
          : null,
      },
      alerts: [],
      sns_log: [],
    });
  }
  throw new Error(`Unexpected fetch: ${method} ${url}`);
}

beforeEach(() => {
  calls = [];
  sessionId = null;
  vi.stubGlobal("fetch", vi.fn(mockFetch));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App demo-mode session flow", () => {
  it("loads an isolated demo session, syncs active fixture from server, and returns to passenger view", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText("Your connection is on track.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Demo Mode" }));

    expect(await screen.findByText("Scenario Studio")).toBeInTheDocument();
    await waitFor(() => expect(sessionId).toMatch(/^demo-[a-z0-9]{16}$/));
    expect(calls.some((c) => c.url === `/api/journey/${sessionId}/reset` && c.method === "POST")).toBe(true);

    const safeBtn = screen.getByRole("button", { name: /^SAFE/ });
    expect(await screen.findByRole("button", { name: /^PATCHY/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: /^SAFE/ })).toHaveAttribute("aria-pressed", "true"));

    // Selecting PATCHY updates the server-backed journey and aria-pressed state.
    await user.click(screen.getByRole("button", { name: /^PATCHY/ }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /^PATCHY/ })).toHaveAttribute("aria-pressed", "true")
    );
    expect(screen.getByRole("button", { name: /^SAFE/ })).toHaveAttribute("aria-pressed", "false");
    expect(calls.some((c) => c.url === `/api/journey/${sessionId}/fixture/patchy`)).toBe(true);
    expect(await screen.findByText(/Recommendation withheld/i)).toBeInTheDocument();
    expect(safeBtn).toBeInTheDocument();

    // Returning to passenger view reloads the shared passenger journey.
    await user.click(screen.getByRole("button", { name: "Passenger View" }));
    await waitFor(() => expect(screen.queryByText("Scenario Studio")).not.toBeInTheDocument());
    expect(await screen.findByText("Your connection is on track.")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  it("switches language and low-light theme from the header", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Your connection is on track.");

    await user.click(screen.getByRole("button", { name: /Switch language to Hindi/i }));
    expect(await screen.findByText("आपका कनेक्शन सही रास्ते पर है।")).toBeInTheDocument();
    expect(screen.getAllByText("12559 शिव गंगा एक्सप्रेस").length).toBeGreaterThan(0);
    expect(screen.getAllByText("12301 हावड़ा राजधानी").length).toBeGreaterThan(0);
    expect(document.documentElement.lang).toBe("hi");

    // The header label is localized too, so match either language's theme toggle.
    const themeBtn = screen.getByRole("button", { name: /low-light|कम रोशनी/i });
    await user.click(themeBtn);
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("night"));
    expect(document.querySelector(".app-shell")).toHaveAttribute("data-theme", "night");
  });

  it("localizes destination names without changing station codes or selection", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Your connection is on track.");
    await user.click(screen.getByRole("button", { name: /Switch language to Hindi/i }));
    const destination = screen.getByRole("button", { name: "चुनें कि आगे की ट्रेन आपको कहाँ ले जाए" });
    expect(destination).toHaveTextContent("नई दिल्ली (NDLS)");
    await user.click(destination);
    await user.click(within(screen.getByRole("listbox")).getByRole("option", { name: "आगरा कैंट (AGC)" }));
    expect(destination).toHaveTextContent("आगरा कैंट (AGC)");
    await user.click(screen.getByRole("button", { name: /Switch language to English/i }));
    expect(screen.getByRole("button", { name: "Choose where the onward train should take you" }))
      .toHaveTextContent("Agra Cantt (AGC)");
  });

  it("switches destination and fog conditions through the custom dropdowns", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Your connection is on track.");

    const destTrigger = screen.getByRole("button", {
      name: "Choose where the onward train should take you",
    });
    expect(destTrigger).toHaveAttribute("aria-haspopup", "listbox");
    await user.click(destTrigger);
    const destListbox = screen.getByRole("listbox", {
      name: "Choose where the onward train should take you",
    });
    expect(within(destListbox).getAllByRole("option")).toHaveLength(2);
    await user.click(within(destListbox).getByRole("option", { name: "Agra Cantt (AGC)" }));

    await waitFor(() =>
      expect(calls.some((c) => c.url === "/api/pair/evaluate" && c.body?.leg2_id === "l2-14163")).toBe(
        true
      )
    );
    expect(destTrigger).toHaveTextContent("Agra Cantt (AGC)");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(
      await screen.findByText("Monitor this transfer closely.")
    ).toBeInTheDocument();

    const fogTrigger = screen.getByRole("button", { name: "Fog conditions (simulation)" });
    await user.click(fogTrigger);
    const fogListbox = screen.getByRole("listbox", { name: "Fog conditions (simulation)" });
    expect(within(fogListbox).getAllByRole("option")).toHaveLength(2);
    await user.click(
      within(fogListbox).getByRole("option", { name: "03:00 IST — Dense Winter Fog" })
    );
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.url === "/api/pair/evaluate" &&
            c.body?.leg2_id === "l2-14163" &&
            c.body?.fog_profile === "dense_night"
        )
      ).toBe(true)
    );
    expect(fogTrigger).toHaveTextContent("03:00 IST — Dense Winter Fog");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("bootstraps this tab's demo session when /demo is opened directly", async () => {
    window.history.pushState({}, "", "/demo");
    render(<App />);

    expect(await screen.findByText("Scenario Studio")).toBeInTheDocument();
    expect(screen.getByText("CONNECTION SIGNAL")).toBeInTheDocument();
    await waitFor(() => expect(sessionId).toMatch(/^demo-[a-z0-9]{16}$/));
    expect(
      calls.some(
        (c) => c.url === `/api/journey/${sessionId}/reset` && c.method === "POST"
      )
    ).toBe(true);
    expect(calls.some((c) => c.url === "/api/journey/demo-1")).toBe(false);
    expect(await screen.findByRole("button", { name: /^SAFE/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("adds extra time to change platforms and re-evaluates immediately", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText("Your connection is on track.")).toBeInTheDocument();
    expect(screen.getByText("Extra time to change platforms")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add 30 extra minutes to change platforms" }));

    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.url === "/api/pair/evaluate" &&
            c.method === "POST" &&
            c.body?.passenger_buffer_mins === 30
        )
      ).toBe(true)
    );
    expect(
      screen.getByRole("button", { name: "Add 30 extra minutes to change platforms" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(await screen.findByText("Consider an alternative train.")).toBeInTheDocument();
    expect(screen.getByText("NEXT ACTION")).toBeInTheDocument();
    expect(screen.getAllByText(/Next Delhi-bound express, 04:40/).length).toBeGreaterThan(0);
  });

  it("shows production-safe retry copy and retries the failed request", async () => {
    const user = userEvent.setup();
    let failOnce = true;
    const base = mockFetch;
    fetch.mockImplementation((url, options) => {
      if (url === "/api/journey/demo-1" && failOnce) {
        failOnce = false;
        return Promise.resolve({
          ok: false,
          status: 503,
          json: async () => ({}),
        });
      }
      return base(url, options);
    });

    render(<App />);
    expect(await screen.findByText("Connection telemetry unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/port 8000/i)).not.toBeInTheDocument();
    expect(screen.getByText(/HTTP 503/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Your connection is on track.")).toBeInTheDocument();
  });
});
