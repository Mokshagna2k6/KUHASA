# KUHASA — three minute demo runbook

The judges only see the video. Record one continuous, legible path through the passenger decision and show the real AWS deployment doing the work. Target **2:35–2:50**, never 3:00.

## Before recording

- Deploy with CDK (see README) and open the **`LiveUrl`** in a large browser window, signed out. Confirm `/api/health` returns `"mode":"aws"`.
- Confirm the SNS email subscription for the topic is **confirmed** and a real transition email lands in the inbox you will show on screen (for example SAFE → PATCHY, or SAFE → MISSED). Email alerts fire only when status *enters* ALERT/UNCERTAIN, so after PATCHY choose SAFE before choosing MISSED. Clicking **Demo Mode** resets this tab's isolated demo session to SAFE.
- Confirm Bedrock Nova Lite model access is enabled. Expand "How KUHASA checks a connection" once and confirm the explanation badge reads **Bedrock Nova Lite** (not "Template fallback") before recording; if it says Template fallback, the audio should say template fallback, not Bedrock.
- On `/demo`: entering Demo Mode resets this tab's isolated demo session to SAFE; click **Run Sweep** to confirm the 7-row self-check shows **7/7 PASS**, with PATCHY listing only `stale-data-moderate-risk` and HIGH RISK listing only `high-miss-probability`.
- Close unrelated tabs, hide notifications, use a 1080p window, and keep the pointer away from the numbers you are quoting.
- Say "simulated timetables and delays" once early and once at the close. Never claim live train positions, real seat availability, or calibrated railway probabilities.

## Script (2:45 total)

| Time | Screen action | Voiceover |
| --- | --- | --- |
| 0:00–0:20 | Open the deployed `LiveUrl` passenger view (SAFE, 2.8%). | "It is 3 AM at a winter-fog junction. A late first train can leave you with too little time to change trains. KUHASA estimates that connection risk — and is honest about how fresh its information is." |
| 0:20–0:40 | Point to the journey board: Varanasi → Kanpur Central → New Delhi; point at the "demonstration data" label. | "This is a Varanasi-to-Delhi journey changing at Kanpur, with a 45-minute gap. These are simulated timetable and delay fixtures, not a live railway feed." |
| 0:40–1:05 | Click **Demo Mode**; in Scenario Studio choose **PATCHY**. Show step 2 in the trace (miss risk 44.3%, σ widened), then step 3: Cedar DENIED with **stale-data-moderate-risk** only. | "The incoming train is 30 minutes late, but its last update is 45 minutes old. KUHASA widens the uncertainty instead of trusting the number. Miss risk is 44.3 percent. Cedar refuses the recommendation for the stale-data rule alone." |
| 1:05–1:30 | Scroll to the verdict (ALERT, 44.3%, 3 min spare), then to the backup plan card (04:40 simulated Delhi-bound express). | "The passenger sees an alert, the reason, and a verifiable fallback: the earliest simulated onward service after the 90th-percentile arrival estimate plus transfer buffer." |
| 1:30–1:55 | Choose **SAFE** (ALERT → SAFE clears the claim), then **MISSED** (89.6%, SAFE → ALERT). Switch to the email inbox and show the new SNS message "KUHASA: ALERT". Back in the app, show the latest alert history row marked Dispatched to SNS. | "At 89.6 percent risk, an alert email leaves through Amazon SNS only when the status transitions. Choosing PATCHY then MISSED would stay inside ALERT and send nothing; SAFE then MISSED is a real transition." |
| 1:55–2:10 | Choose **UNCERTAIN** (75-minute update). | "When the last update is older than 60 minutes, KUHASA refuses to calculate a reassuring number. It says UNCERTAIN and tells the passenger to confirm with station staff." |
| 2:10–2:35 | Expand "How KUHASA checks a connection". Show the distribution chart, the Cedar rule block, and the explanation badge. Optionally briefly show the Run Sweep 7/7 table. | "The risk engine calculates. The Cedar policy decides, deterministically. Amazon Bedrock Nova Lite only writes the explanation from those verified facts — it cannot change the decision. On AWS that runs through API Gateway, Lambda, DynamoDB, SNS and EventBridge, with the app on CloudFront." |
| 2:35–2:45 | Return to the passenger verdict and hold on the primary screen. | "KUHASA helps a passenger decide whether to trust a connection estimate in winter fog. Timetables and risk parameters shown here are simulated demonstration assumptions." |

## Cut checklist

- Hard limit: under 3:00. Export at 2:45–2:50 to leave room for YouTube rounding.
- 1080p or higher, readable text, captions or clear audio, no dead air.
- The deployed URL, the real SNS email, and the Bedrock/Template badge are visible on screen — AWS must be shown, not just named.
- Upload to YouTube as Public or Unlisted; open the link in a signed-out browser and confirm it plays before submitting.
- Put the live URL and the video link at the top of the README and in the submission form.
