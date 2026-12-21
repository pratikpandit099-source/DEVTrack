# Code0 (`frigga.code0`) Development Log

This file records genuine engineering activities performed with the **Code0 (CodeZero) VS Code extension** (`frigga.code0`) during **DevTrack** development, along with independent verification steps and final outcomes.

> **Note for submission:** Replace the template placeholders below with your actual completed Code0 sessions (aim for **3–5 specific tasks**). Do not claim Code0 completed any task you did not actually run and verify yourself.

---

## Setup Observation (Real Issue Encountered)
- **What happened:** When trying to drive **Cursor** inside CodeZero, the extension reported:
  `Cursor ACP connection closed. It last said: Node.js v24.18.1`
- **Root cause verified:** Checked local `PATH` (`Get-Command cursor-agent, cursor, claude, codex, copilot`) — only `cursor.cmd` (the IDE launcher) was installed, not the standalone `cursor-agent` CLI.
- **Resolution:** Configure OpenRouter (free API key) inside CodeZero Settings, or install `cursor-agent` CLI separately before selecting Cursor as the provider.

---

## Activity 1 — Module 4: Smart Priority Engine Testing
- **Target files:** `server/src/services/priorityEngine.js`, `server/tests/priorityEngine.test.js`
- **Prompt asked in Code0:** `[Paste the exact prompt you ran in Code0]`
- **What Code0 suggested / checked:** `[Summarize what Code0 reviewed, generated, or flagged]`
- **What I accepted or modified:** `[Note any edits you made after reviewing]`
- **Independent verification:** Ran `npm test` in `server/` (`tests/priorityEngine.test.js`) — verified severity baselines, overdue (`+25`), aging `≥ 3d` (`+15`), stale `≥ 7d` (`+10`), unassigned bug (`+5`), score cap (`100`), `Done` exclusion (`0`), and project health classification.
- **Final outcome:** Pass (`7/7` unit tests passing in `priorityEngine.test.js`).

---

## Activity 2 — *(e.g., Mongoose Schema / Authorization Audit)*
- **Prompt asked in Code0:** `[Paste exact prompt]`
- **What Code0 suggested / changed:** `[Files or suggestions]`
- **What I accepted or modified:** `[Review notes]`
- **Independent verification:** `[Command / API check / DevTools check]`
- **Final outcome:** `[Pass / Defect fixed]`

---

## Activity 3 — *(e.g., API Endpoint / Filtering Review)*
- **Prompt asked in Code0:** `[Paste exact prompt]`
- **What Code0 suggested / changed:** `[Files or suggestions]`
- **What I accepted or modified:** `[Review notes]`
- **Independent verification:** `[Command / API check / DevTools check]`
- **Final outcome:** `[Pass / Defect fixed]`

---

## Activity 4 — *(e.g., Frontend ↔ Backend Integration Review)*
- **Prompt asked in Code0:** `[Paste exact prompt]`
- **What Code0 suggested / changed:** `[Files or suggestions]`
- **What I accepted or modified:** `[Review notes]`
- **Independent verification:** `[Command / API check / DevTools check]`
- **Final outcome:** `[Pass / Defect fixed]`

---

## Activity 5 — *(e.g., Test Coverage & Edge-Case Debugging)*
- **Prompt asked in Code0:** `[Paste exact prompt]`
- **What Code0 suggested / changed:** `[Files or suggestions]`
- **What I accepted or modified:** `[Review notes]`
- **Independent verification:** `[Command / API check / DevTools check]`
- **Final outcome:** `[Pass / Defect fixed]`
