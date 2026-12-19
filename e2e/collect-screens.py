#!/usr/bin/env python3
import shutil
import sys
from pathlib import Path

out = Path(sys.argv[1])
screens = out / "screens"
screens.mkdir(parents=True, exist_ok=True)
found = []
for path in (out / "maestro").rglob("*.png"):
    found.append(path)
for path in Path.cwd().glob("*.png"):
    found.append(path)
for path in sorted(found, key=lambda item: item.name):
    target = screens / path.name
    if not target.exists():
        shutil.copy2(path, target)
print(f"collected {len(list(screens.glob('*.png')))} screenshots")
