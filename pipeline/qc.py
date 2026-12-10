"""Automatic quality checks on the finished video."""
from __future__ import annotations
import json, re
from pathlib import Path
from .common import run, MIN_S, MAX_S

def qc(video: Path, ass: Path | None = None) -> dict:
    info = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(video)]).stdout)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = [s for s in info["streams"] if s["codec_type"] == "audio"]
    dur = float(info["format"]["duration"])
    checks = {
        "duration_45_60s": MIN_S <= dur <= MAX_S,
        "resolution_1080x1920": (v["width"], v["height"]) == (1080, 1920),
        "has_audio": bool(a),
    }
    r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af", "ebur128=peak=true", "-f", "null", "-"])
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    lufs = float(m[-1]) if m else None
    checks["loudness_-18_to_-10_LUFS"] = lufs is not None and -18 <= lufs <= -10
    bd = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-vf", "blackdetect=d=0.5:pix_th=0.05", "-an", "-f", "null", "-"])
    black = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bd.stderr)
    checks["no_black_frames"] = not black
    if ass is not None:
        checks["captions_present"] = ass.read_text().count("Dialogue:") > 40
    return {"ok": all(checks.values()), "duration_s": round(dur, 2), "size": f"{v['width']}x{v['height']}",
            "fps": v.get("r_frame_rate"), "loudness_lufs": lufs, "black_segments": black, "checks": checks}
