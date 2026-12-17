# KUHASA three minute demo runbook

Use this as the recording plan for the Winter Hacks submission video. The judging page says the video is what judges see, so record one continuous, legible path through the passenger decision and the technical reason behind it.

## Before recording

- Start the backend and frontend, then confirm the home page loads with the seeded `demo-1` journey.
- Confirm the `/demo` page loads. Select `SAFE` to reset the fixture, then select `PATCHY`; confirm the evaluation becomes `ALERT`, shows a 45-minute-old incoming update, and reports the Cedar decision. The API test covers the SAFE → WATCH → ALERT → UNCERTAIN transition; use the actual response on screen.
- Use a large browser window, close unrelated tabs, and keep the cursor away from the key values.
- Check whether the current run is local or connected to AWS. Describe AWS services as active only when the current environment actually invokes them. Read any Bedrock/template-fallback and SNS state exactly as shown.
- Do not claim live train positions, real timetable verification, message delivery, or calibrated railway probabilities. The current train data and risk parameters are demonstration fixtures and assumptions.

## Recording plan

| Time | Screen action | Voiceover |
| --- | --- | --- |
| 0:00–0:20 | Start on the passenger page with the connection signal visible. | “A late first train can leave a passenger with too little time to change. KUHASA estimates that connection risk and explains what it knows—and how fresh that information is.” |
| 0:20–0:45 | Show the selected two-train route and Kanpur transfer. Point to the simulated-data label. | “This example is a Varanasi-to-Delhi trip through Kanpur. These are clearly labelled demonstration train and delay data, not a live railway feed.” |
| 0:45–1:00 | Open Demo Mode / Scenario Studio. | “Now I’ll change one condition to show how a stale location update changes the decision.” |
| 1:00–1:45 | Select **SAFE** to establish the baseline, then **PATCHY**. Show the 45-minute update age, the new connection status, and the Cedar decision in the trace. | “The incoming train is 30 minutes late, but its last update is 45 minutes old. KUHASA widens its arrival estimate. The risk becomes an alert, and Cedar returns DENIED for the stale-data rule.” |
| 1:45–2:15 | Show the fallback card and the notification result from the current response. | “The app checks the seeded onward timetable for a viable alternative. The notification history shows the actual processing state; it does not claim a message was delivered unless delivery is confirmed.” |
| 2:15–2:40 | Expand “How KUHASA checks a connection.” Show the risk distribution, Cedar panel, and Bedrock/fallback source. | “The probability calculation, deterministic Cedar gate, and natural-language explanation have separate jobs. The explanation can’t change the policy decision.” |
| 2:40–3:00 | Return to the passenger recommendation and close on the journey. | “KUHASA helps a passenger understand whether to trust a connection estimate and what to consider next. This prototype uses simulated data; the risk values are demo assumptions, not railway-calibrated forecasts.” |

## Keep the cut focused

- Keep the passenger decision on screen longer than the technical panels.
- Show the SAFE → PATCHY transition rather than listing every fixture.
- If the selected run does not produce an eligible fallback or a dispatched SNS event, narrate the actual state instead of forcing the expected line.
- Include a brief AWS architecture view only if it matches the services used in the recorded environment.
