# KUHASA — three minute demo runbook

The judges only see the video. Record one continuous, legible path through the passenger decision and show the real AWS deployment doing the work. Target **2:35–2:50**, never 3:00. Lead with the passenger's story; save the architecture explanation for the second half.

## Before recording

- Deploy with CDK (see README) and open the **`LiveUrl`** in a large browser window, signed out. Confirm `/api/health` returns `"mode":"aws"`.
- Confirm the SNS email subscription for the topic is **confirmed** and a real transition email lands in the inbox you will show on screen (for example SAFE → PATCHY, or SAFE → MISSED). Email alerts fire only when status *enters* ALERT/UNCERTAIN, so after PATCHY choose SAFE before choosing MISSED. Clicking **Demo Mode** resets this tab's isolated demo session to SAFE.
- Confirm Bedrock Nova Lite model access is enabled. Expand "How KUHASA checks a connection" once and confirm the explanation badge reads **Bedrock Nova Lite** (not "Template fallback") before recording; if it says Template fallback, the audio should say template fallback, not Bedrock.
- On `/demo`: opening the URL directly bootstraps this tab's isolated session to SAFE. **Scenario Studio** is a secondary demo tool under the journey board and verdict; clicking **Run Sweep** should show **7/7 PASS**, with PATCHY listing only `stale-data-moderate-risk` and HIGH RISK listing only `high-miss-probability`. Keep the technical trace toggle collapsed unless you are explicitly showing it.
- Optional passenger-view beat: the **Extra time to change platforms** control re-evaluates the connection immediately; increasing it can turn a SAFE connection into WATCH/ALERT with the backup train shown in the verdict card.
- Close unrelated tabs, hide notifications, use a 1080p window, and keep the pointer away from the numbers you are quoting.
- Say "simulated timetables and delays" once early and once at the close. Never claim live train positions, real seat availability, or calibrated railway probabilities.

## Script (2:45 total)

| Time | Screen action | Voiceover |
| --- | --- | --- |
| 0:00–0:20 | Open the deployed `LiveUrl` passenger view (SAFE, 2.8%). Hold on the journey board + verdict together above the fold. | "It is 3 AM at a winter-fog junction. A passenger is heading home on two trains. Their first train is running late, and the onward train will not wait. KUHASA estimates whether that connection will hold — and is honest about how fresh its information is." |
| 0:20–0:40 | Point to the transfer timeline (scheduled arrival, estimated arrival, time to change platforms, departure), the update-age badge beside each train, and the "demonstration data" label. | "This is a Varanasi-to-Delhi journey changing at Kanpur Central. These are simulated timetable and delay fixtures, not a live railway feed. Notice the last update age beside each train: older updates widen the uncertainty range instead of making the estimate look more certain." |
| 0:40–1:05 | Click **Demo Mode**; the verdict stays on screen and Scenario Studio appears below it. Choose **PATCHY**. Point to the verdict updating to ALERT (44.3%) and the "Why" line. | "The incoming train is 30 minutes late, but its last update is 45 minutes old. KUHASA widens the uncertainty instead of trusting the number. Even though the scheduled gap looks comfortable, miss risk is 44.3 percent — and the deterministic Cedar policy refuses the recommendation." |
| 1:05–1:30 | Stay on the verdict: show the **Next Action** block with the backup train, then scroll to the backup plan card (simulated 04:40 Delhi-bound express). | "When the connection is at risk, KUHASA shows the next action immediately. The fallback is the earliest simulated onward service after the 90th-percentile arrival estimate plus transfer buffer — clearly labelled as a seeded, simulated timetable." |
| 1:30–1:55 | Choose **SAFE** (ALERT → SAFE clears the claim), then **MISSED** (89.6%, SAFE → ALERT). Switch to the email inbox and show the new SNS message "KUHASA: ALERT". Back in the app, show the latest alert history row marked Dispatched to SNS. | "At 89.6 percent risk, an alert email leaves through Amazon SNS — but only when the status transitions. Choosing PATCHY then MISSED would stay inside ALERT and send nothing. SAFE then MISSED is a real transition, so the email arrives." |
| 1:55–2:10 | Choose **UNCERTAIN** (75-minute update). | "When the last update is older than 60 minutes, KUHASA refuses to calculate a reassuring number. It says UNCERTAIN and tells the passenger to confirm with station staff." |
| 2:10–2:35 | Open "How KUHASA checks a connection" to show the probability distribution, the Cedar rule block, and the explanation badge (Bedrock Nova Lite in AWS mode). Briefly show the Run Sweep 7/7 table if useful. | "Here is how it works: the risk engine calculates the distribution, Cedar decides deterministically which rules forbid a recommendation, and Amazon Bedrock Nova Lite only writes the explanation from those verified facts — it cannot change the decision. On AWS that runs through API Gateway, Lambda, DynamoDB, SNS and EventBridge, with the app served from CloudFront." |
| 2:35–2:45 | Return to the passenger verdict and hold on the primary screen. | "KUHASA helps a passenger decide whether to trust a connection estimate in winter fog. Timetables and risk parameters shown here are simulated demonstration assumptions." |

## Cut checklist

- Hard limit: under 3:00. Export at 2:45–2:50 to leave room for YouTube rounding.
- 1080p or higher, readable text, captions or clear audio, no dead air.
- The deployed URL, the real SNS email, and the Bedrock/Template badge are visible on screen — AWS must be shown, not just named.
- Upload to YouTube as Public or Unlisted; open the link in a signed-out browser and confirm it plays before submitting.
- Put the live URL and the video link at the top of the README and in the submission form.
