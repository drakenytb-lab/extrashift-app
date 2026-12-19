#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${E2E_OUT:-$ROOT/e2e-artifacts}"
APP_PATH="${APP_PATH:-}"
BUNDLE_ID="nl.extrashift.app"
mkdir -p "$OUT/screens" "$OUT/maestro" "$OUT/logs"

if [ -z "$APP_PATH" ]; then
  APP_PATH="$(find "$ROOT/ios/build-sim/Build/Products" -name '*.app' -path '*iphonesimulator*' -print -quit || true)"
fi
if [ -z "$APP_PATH" ] || [ ! -d "$APP_PATH" ]; then
  echo "Simulator .app bundle not found" >&2
  exit 1
fi

pick_device() {
  python3 - << 'PY'
import json, subprocess
want = ["iPhone 16 Pro", "iPhone 17 Pro", "iPhone 16", "iPhone 17", "iPhone 15 Pro"]
raw = json.loads(subprocess.check_output(["xcrun", "simctl", "list", "devices", "available", "-j"]))
found = []
for runtime, devices in raw.get("devices", {}).items():
    if "iOS" not in runtime:
        continue
    for device in devices:
        if device.get("isAvailable"):
            found.append(device)
names = {device["name"]: device["udid"] for device in found}
for name in want:
    if name in names:
        print(names[name] + "\t" + name)
        raise SystemExit(0)
if found:
    print(found[0]["udid"] + "\t" + found[0]["name"])
    raise SystemExit(0)
raise SystemExit("No available iPhone simulator")
PY
}

DEVICE_LINE="$(pick_device)"
UDID="${DEVICE_LINE%%$'\t'*}"
DEVICE_NAME="${DEVICE_LINE#*$'\t'}"
echo "Using $DEVICE_NAME $UDID"
echo "$DEVICE_NAME" > "$OUT/device.txt"
echo "$UDID" >> "$OUT/device.txt"

defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false || true
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl uninstall "$UDID" "$BUNDLE_ID" || true
xcrun simctl install "$UDID" "$APP_PATH"
# Newer simulator runtimes reject privacy grants with "Operation not permitted".
# Permission sheets are handled in the Maestro flows instead.
xcrun simctl location "$UDID" set 51.5606,5.0919 >/dev/null 2>&1 || true

export MAESTRO_DRIVER_STARTUP_TIMEOUT=180000
FLOW_STATUS=0
: > "$OUT/flows.tsv"

shopt -s nullglob
for flow in "$ROOT"/e2e/maestro/*.yaml; do
  name="$(basename "$flow" .yaml)"
  echo "=== Running $name ==="
  set +e
  maestro test "$flow" \
    --udid "$UDID" \
    --format junit \
    --output "$OUT/maestro/${name}.xml" \
    --debug-output "$OUT/maestro/${name}" \
    > "$OUT/logs/${name}.log" 2>&1
  code=$?
  set -e
  echo -e "${name}\t${code}" >> "$OUT/flows.tsv"
  if [ "$code" -ne 0 ]; then
    FLOW_STATUS=1
    echo "Flow $name failed with $code"
    tail -n 80 "$OUT/logs/${name}.log" || true
  fi
  xcrun simctl io "$UDID" screenshot "$OUT/screens/zz-${name}-end.png" || true
  shopt -s nullglob
  for shot in "$ROOT"/[0-9]*.png "$ROOT"/step-*.png; do
    mv "$shot" "$OUT/screens/"
  done
done

python3 "$ROOT/e2e/collect-screens.py" "$OUT"
node "$ROOT/e2e/write-report.mjs" "$OUT"

xcrun simctl shutdown "$UDID" || true
exit "$FLOW_STATUS"
