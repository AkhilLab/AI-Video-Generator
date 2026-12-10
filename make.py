#!/usr/bin/env python3
"""Topic in, finished 9:16 Short out.

  python make.py --topic "why hasn't the Sun swallowed the Earth yet"      # Claude writes the script (needs ANTHROPIC_API_KEY)
  python make.py --script examples/why_sun_hasnt_swallowed_earth.json       # use a ready script, no API key needed
"""
from __future__ import annotations
import argparse, json, shutil, subprocess, sys, time
from pathlib import Path

from pipeline.common import ROOT, MIN_S, MAX_S, load_script, slugify, need
from pipeline import tts, music, captions, assemble, qc

TARGET = 54.0  # aim for the middle of the 45-60 s window


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--topic"); ap.add_argument("--script")
    ap.add_argument("--tts", default="auto", choices=["auto", "edge", "kokoro", "elevenlabs"])
    ap.add_argument("--voice"); ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--out", default=str(ROOT / "output"))
    ap.add_argument("--skip-render", action="store_true", help="reuse work/<slug>/render.mp4 if present")
    ap.add_argument("--stills", action="store_true", help="save a preview frame per shot")
    a = ap.parse_args()
    if not (a.topic or a.script):
        ap.error("give --topic or --script")
    for t in ("ffmpeg", "ffprobe", "node"):
        need(t)
    t_start = time.time()

    # 1) script + scene plan
    if a.script:
        script = load_script(a.script)
    else:
        from pipeline.script_gen import generate
        print("[1/7] Claude is writing the script...")
        script = generate(a.topic)
    slug = slugify(script.get("topic") or a.topic or "video")
    work = ROOT / "work" / slug; work.mkdir(parents=True, exist_ok=True)
    (work / "script.json").write_text(json.dumps(script, indent=2))
    shots = script["shots"]
    print(f"[1/7] script ready: {len(shots)} shots")

    # 2) narration, fitted to 45-60 s
    engine = tts.pick_engine(a.tts)
    print(f"[2/7] narration with '{engine}' voice...")
    speed = 1.0
    voice_wav = work / "voice.wav"
    for attempt in range(3):
        timings, total = tts.build_voice(shots, engine, a.voice, speed, voice_wav)
        print(f"      speed {speed:.2f} -> {total:.1f}s")
        if 50.0 <= total <= 58.5 or engine == "elevenlabs":
            break
        speed = max(0.85, min(1.3, speed * total / TARGET))
    if not MIN_S <= total <= MAX_S:
        print(f"WARNING: narration is {total:.1f}s, outside {MIN_S:.0f}-{MAX_S:.0f}s; edit the script length")

    # 3) timeline for the renderer
    timeline = {"fps": a.fps, "shots": [
        {"start": round(t["start"], 3), "dur": round(t["dur"], 3), "set": s["set"], "params": s.get("params", {}),
         "cam": s.get("cam", "none"), "mood": s.get("mood", "wonder")} for s, t in zip(shots, timings)]}
    (work / "timeline.json").write_text(json.dumps(timeline, indent=2))
    (work / "words.json").write_text(json.dumps([t["words"] for t in timings], indent=1))

    # 4) 3D render (silent)
    render_mp4 = work / "render.mp4"
    if a.skip_render and render_mp4.exists():
        print("[3/7] reusing existing render")
    else:
        print(f"[3/7] rendering {total:.0f}s of 3D animation at {a.fps} fps (a few minutes on CPU)...")
        cmd = ["node", str(ROOT / "render" / "render.js"), str(work / "timeline.json"), str(render_mp4), "--fps", str(a.fps)]
        if a.stills: cmd += ["--stills", str(work / "stills")]
        subprocess.run(cmd, check=True, cwd=ROOT)

    # 5) music (mood per shot)
    print("[4/7] composing music...")
    music_wav = work / "music.wav"
    secs = music.render_music(timeline["shots"], total, music_wav)
    print("      sections:", ", ".join(f"{s['mood']} {s['start']:.0f}-{s['end']:.0f}s" for s in secs))

    # 6) captions
    print("[5/7] building captions...")
    ass = work / "captions.ass"
    ass.write_text(captions.build_ass([t["words"] for t in timings], total))

    # 7) assemble + QC
    out_dir = Path(a.out); out_dir.mkdir(parents=True, exist_ok=True)
    final = out_dir / f"{slug}.mp4"
    print("[6/7] assembling final video...")
    assemble.assemble(render_mp4, voice_wav, music_wav, ass, final, total, work)
    print("[7/7] quality checks...")
    report = qc.qc(final, ass)
    report["engine"] = engine; report["title"] = script.get("title"); report["description"] = script.get("description")
    (out_dir / f"{slug}.report.json").write_text(json.dumps(report, indent=2))
    for k, v in report["checks"].items():
        print(f"      {'PASS' if v else 'FAIL'}  {k}")
    print(f"\n{'OK' if report['ok'] else 'CHECK FAILED'}: {final}  ({report['duration_s']}s, {time.time() - t_start:.0f}s total)")
    sys.exit(0 if report["ok"] else 2)


if __name__ == "__main__":
    main()
