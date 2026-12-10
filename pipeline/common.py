"""Shared constants, validation and helpers."""
from __future__ import annotations
import json, re, subprocess, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SETS = {
    "hook": "Angry Sun looming over a nervous Earth buddy (opening shot)",
    "question": "Kid character with a floating '?' in front of the Sun; params.anim: point|awe|shrug|idle",
    "orbit": "Top-down 3D orbit: Earth buddy circles the Sun with a gravity arrow; params.label",
    "sideways": "Earth buddy with gravity arrow and velocity arrow, speed lines",
    "longfall": "Kid standing on a small Earth looking at a huge Sun; params.anim: awe|cheer|idle",
    "fight": "Sun with inward gravity arrows and outward fusion arrows; params.emphasis: both|gravity|fusion",
    "fuel": "Hydrogen particles streaming into the Sun with a big number overlay",
    "suspense": "Close-up kid gulping with red light and a '!' sign",
    "clock": "Sun buddy with '5 BILLION YEARS LEFT' overlay",
    "redgiant": "Giant red Sun swelling behind a panicking Earth buddy",
    "boil": "Earth buddy overheating, oceans boiling, steam; '1 BILLION YEARS' overlay",
    "stretch": "Top-down view: Earth's orbit widens then it is pulled toward the red giant",
    "shrug": "Kid shrugging among floating question marks; params.text for a big overlay line",
    "cta": "Earth buddy and cheering kid with SWALLOWED? / SURVIVES? comment-bait buttons",
    "outro": "Sun, Earth buddy and kid waving goodbye (use for the final follow line)",
}
CAMS = ["none", "push", "pull", "drift", "shake", "punch"]
MOODS = ["tense", "wonder", "epic", "dark", "upbeat"]
MIN_S, MAX_S = 45.0, 60.0


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        raise RuntimeError(f"command failed: {' '.join(map(str, cmd))}\n{r.stderr[-2000:]}")
    return r


def probe_duration(path) -> float:
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)])
    return float(r.stdout.strip())


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60] or "video"


def count_words(s: str) -> int:
    return len(re.findall(r"[A-Za-z0-9'’-]+", s))


def validate_script(script: dict) -> list[str]:
    """Return a list of problems (empty = valid)."""
    errs = []
    shots = script.get("shots")
    if not isinstance(shots, list) or not shots:
        return ["script.shots missing or empty"]
    total = 0
    for i, s in enumerate(shots):
        n = count_words(s.get("text", ""))
        total += n
        if n == 0: errs.append(f"shot {i+1}: empty text")
        if n > 15: errs.append(f"shot {i+1}: {n} words (max 15, so each visual lasts 2-4 s)")
        if s.get("set") not in SETS: errs.append(f"shot {i+1}: unknown set {s.get('set')!r}")
        if s.get("cam", "none") not in CAMS: errs.append(f"shot {i+1}: unknown cam {s.get('cam')!r}")
        if s.get("mood", "wonder") not in MOODS: errs.append(f"shot {i+1}: unknown mood {s.get('mood')!r}")
    if not 14 <= len(shots) <= 24: errs.append(f"{len(shots)} shots (need 14-24)")
    if not 120 <= total <= 170: errs.append(f"{total} words total (need 120-170 for a 45-60 s video)")
    return errs


def load_script(path) -> dict:
    s = json.loads(Path(path).read_text())
    errs = validate_script(s)
    if errs:
        raise ValueError("invalid script:\n  " + "\n  ".join(errs))
    return s


def need(tool: str):
    if not shutil.which(tool):
        raise SystemExit(f"{tool} is required but was not found on PATH")
