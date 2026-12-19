# iPhone Simulator E2E

This suite builds the real iOS Simulator app and drives it with Maestro.

- Workflow: `.github/workflows/ios-simulator-e2e.yml`
- Flows: `e2e/maestro/`
- Runner: `e2e/run-ios-simulator-e2e.sh`

Launch modes used only by the simulator suite, opened with `extrashift://e2e?mode=...` and ignored on a real device:

- `welcome` keeps the signed-out welcome screen
- `worker-live` seeds a logged-in worker so LIVE uses remote shifts
- `worker` seeds a local verified worker so demo live cards can be booked
- `employer` seeds the company tabs

The suite does not change product UI. Known visual and data bugs are asserted in `11-known-bugs.yaml` and recorded in `report.json` / `report.md`.
