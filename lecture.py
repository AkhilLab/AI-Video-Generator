#!/usr/bin/env python3
"""Long-format lecture video (16:9, 1280x720) from a lecture script.

  python lecture.py lecture/waves_class12.json --tts kokoro --jobs 2
  python lecture.py lecture/waves_class12.json --tts edge        # free Edge Hindi voice (better), needs internet

Stages (cached in work/<name>/): voice per line -> timeline -> parallel 3D/diagram render in chunks -> music -> mix -> QC.
"""
from __future__ import annotations
import argparse, hashlib, json, re, subprocess, sys, time
from pathlib import Path
import numpy as np, soundfile as sf

from pipeline import tts, music
from pipeline.common import ROOT, run, probe_duration, need

SR = tts.SR
FPS = 24


def synth_cached(text, engine, voice, speed, cache: Path):
    key = hashlib.sha1(f"{engine}|{voice}|{speed}|{tts.LANG}|{text}".encode()).hexdigest()[:20]
    f = cache / f"{key}.npz"
    if f.exists():
        z = np.load(f, allow_pickle=True); return z["x"], json.loads(str(z["w"]))
    x, words = tts.synthesize_line(text, engine, voice, speed)
    np.savez(f, x=x.astype(np.float32), w=json.dumps(words))
    return x, words


def split_sentences(text, maxlen=135):
    """Split on sentence ends; further split very long sentences at a comma/space near the middle."""
    parts = [p.strip() for p in re.split(r"(?<=[।?!])\s+", text) if p.strip()]
    out = []
    for p in parts:
        while len(p) > maxlen:
            cut = max(p.rfind(", ", 0, maxlen), p.rfind(" ", 0, maxlen) if p.rfind(", ", 0, maxlen) < maxlen * 0.45 else -1)
            if cut < maxlen * 0.4: cut = p.rfind(" ", 0, maxlen)
            out.append(p[:cut + 1].strip()); p = p[cut + 1:].strip()
        if p: out.append(p)
    return out


def build(script: dict, engine, voice, speed, work: Path):
    cache = work / "cache"; cache.mkdir(parents=True, exist_ok=True)
    LEAD_SEG, GAP_LINE, TAIL = 0.45, 0.30, 0.35
    t = 0.0; segs = []; chunks = []; nlines = 0
    for si, seg in enumerate(script["segments"]):
        s0 = t; t += LEAD_SEG
        lines = []
        li = 0
        for ln in seg["lines"]:
            for part in split_sentences(ln["say"]):
                x, words = synth_cached(part, engine, voice, speed, cache)
                d = len(x) / SR
                show = ln.get("show", len(lines) + 1 if "show" not in ln else None)
                lines.append({"say": part, "start": t, "speechStart": t, "speechEnd": t + d, "end": t + d + GAP_LINE * 0.5,
                              "show": ln["show"] if "show" in ln else li + 1, **({"anim": ln["anim"]} if "anim" in ln else {})})
                chunks.append((int(t * SR), x)); t += d + (GAP_LINE if part is not None else 0); nlines += 1
            li += 1
        hold = seg.get("hold", 2.0 if seg["scene"] == "diagram" else 0.8)
        t += hold + TAIL
        segs.append({"id": seg.get("id", f"s{si}"), "scene": seg["scene"], "params": seg.get("params", {}), "chip": seg.get("chip"),
                     "teacher": seg.get("teacher"), "start": s0, "dur": t - s0, "lines": lines})
        print(f"  [{si + 1}/{len(script['segments'])}] {seg.get('id', '')}: {t - s0:.0f}s", flush=True)
    total = t
    buf = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for off, x in chunks: buf[off:off + len(x)] += x
    buf = buf / (np.max(np.abs(buf)) or 1) * 0.89
    sf.write(work / "voice.wav", buf, SR)
    tl = {"total": total, "chip": script.get("chip", ""), "title": script.get("title", ""), "fps": FPS, "segments": segs}
    (work / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    return tl, nlines


def render_chunks(work: Path, tl, jobs: int, chunk_s: int, force=False):
    total = tl["total"]; n = int(np.ceil(total / chunk_s)); outs = []
    pending = []
    for i in range(n):
        f = work / "chunks" / f"c{i:03d}.mp4"; outs.append(f); f.parent.mkdir(exist_ok=True)
        a, b = i * chunk_s, min(total, (i + 1) * chunk_s)
        if f.exists() and not force: continue
        pending.append((i, f, a, b))
    running = []
    t0 = time.time()
    while pending or running:
        while pending and len(running) < jobs:
            i, f, a, b = pending.pop(0)
            tmp = f.with_suffix(".part.mp4")
            p = subprocess.Popen(["node", str(ROOT / "render" / "lecture_render.js"), str(work / "timeline.json"), str(tmp), "--fps", str(FPS), "--from", str(a), "--to", str(b)],
                                 cwd=ROOT, stdout=subprocess.DEVNULL, stderr=open(work / "chunks" / f"c{i:03d}.log", "w"))
            running.append((p, i, tmp, f))
        time.sleep(3)
        for r in running[:]:
            p, i, tmp, f = r
            if p.poll() is not None:
                running.remove(r)
                if p.returncode != 0: raise RuntimeError(f"chunk {i} failed; see {work}/chunks/c{i:03d}.log")
                tmp.rename(f); print(f"  chunk {i + 1}/{n} done ({time.time() - t0:.0f}s elapsed)", flush=True)
    return outs


def make_music(work: Path, mins=2.0):
    out = work / "music_loop.wav"
    if out.exists(): return out
    x = music.section("wonder", mins * 60)
    xf = int(3 * SR); x = x.copy()
    head = x[:xf].copy(); tail = x[-xf:].copy()
    x[-xf:] = tail * np.linspace(1, 0, xf) + head * np.linspace(0, 1, xf)  # seamless loop
    x = x[:-xf] if False else x
    x = x / (np.max(np.abs(x)) or 1) * 0.8
    sf.write(out, x.astype(np.float32), SR); return out


def final_mix(work: Path, chunks, total, out: Path, music_wav: Path):
    lst = work / "chunks.txt"; lst.write_text("".join(f"file '{c.resolve()}'\n" for c in chunks))
    fc = ("[2:a]volume=0.16,afade=t=in:d=3[m0];[1:a]asplit=2[v][vk];"
          "[m0][vk]sidechaincompress=threshold=0.015:ratio=8:attack=20:release=500[md];"
          "[v][md]amix=inputs=2:duration=first:normalize=0[a0];[a0]loudnorm=I=-16:TP=-1.5:LRA=11[a]")
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(work / "voice.wav"),
         "-stream_loop", "-1", "-i", str(music_wav), "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{total:.3f}",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-movflags", "+faststart", str(out)])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("script"); ap.add_argument("--tts", default="kokoro", choices=["edge", "kokoro", "elevenlabs"])
    ap.add_argument("--voice"); ap.add_argument("--speed", type=float, default=0.95)
    ap.add_argument("--jobs", type=int, default=2); ap.add_argument("--chunk", type=int, default=300)
    ap.add_argument("--audio-only", action="store_true", help="only synthesize voice + timeline (to measure the duration)")
    ap.add_argument("--only", help="comma list of segment ids to include (quick preview)")
    ap.add_argument("--out", default=str(ROOT / "output"))
    a = ap.parse_args()
    for t in ("ffmpeg", "ffprobe", "node"): need(t)
    script = json.loads(Path(a.script).read_text())
    if a.only: keep = set(a.only.split(",")); script["segments"] = [s for s in script["segments"] if s.get("id") in keep]
    name = Path(a.script).stem + ("_preview" if a.only else "")
    work = ROOT / "work" / name; work.mkdir(parents=True, exist_ok=True)
    tts.LANG = script.get("lang", "en-us")
    t0 = time.time()
    print(f"[1/4] narration ({a.tts}, lang={tts.LANG}, speed {a.speed})...")
    tl, nlines = build(script, a.tts, a.voice, a.speed, work)
    print(f"      {nlines} lines, total {tl['total'] / 60:.1f} min  ({time.time() - t0:.0f}s)")
    if a.audio_only: return
    print(f"[2/4] rendering {tl['total'] / 60:.1f} min of video in chunks with {a.jobs} workers...")
    chunks = render_chunks(work, tl, a.jobs, a.chunk)
    print("[3/4] music + final mix...")
    mus = make_music(work)
    out = Path(a.out); out.mkdir(exist_ok=True); final = out / f"{name}.mp4"
    final_mix(work, chunks, tl["total"], final, mus)
    d = probe_duration(final)
    print(f"[4/4] done: {final}  ({d / 60:.1f} min, {final.stat().st_size / 1e6:.0f} MB, {time.time() - t0:.0f}s)")


if __name__ == "__main__":
    main()
