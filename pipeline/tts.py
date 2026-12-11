"""Narration: free local/online TTS with per-word timings.

Engines (``--tts``):
  auto        edge -> kokoro (first that works)
  edge        Microsoft Edge neural voices via the free ``edge-tts`` package (real word timings, needs internet)
  kokoro      Kokoro-82M, runs fully offline (Apache-2.0); word timings are estimated from text
  elevenlabs  ElevenLabs API (paid plan needed for commercial use); real character timings
"""
from __future__ import annotations
import asyncio, base64, io, json, os, re, urllib.request
from pathlib import Path
import numpy as np
import soundfile as sf
from .common import ROOT, run

SR = 44100
KOKORO_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
KOKORO_FILES = ["kokoro-v1.0.int8.onnx", "voices-v1.0.bin"]
DEFAULT_VOICE = {"edge": "en-US-AndrewNeural", "kokoro": "am_michael", "elevenlabs": "pNInz6obpgDQGcFmaJgB"}
DEFAULT_VOICE_HI = {"edge": "hi-IN-MadhurNeural", "kokoro": "hm_omega", "elevenlabs": "pNInz6obpgDQGcFmaJgB"}
LANG = "en-us"   # set to "hi" for Hindi/Hinglish (Devanagari) narration
WORD_RE = re.compile(r"\S+")


# ---------- helpers ----------
def _load_wav(path: Path) -> np.ndarray:
    """Decode any audio file to mono float32 @ 44.1 kHz."""
    out = path.with_suffix(".norm.wav")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(out)])
    x, _ = sf.read(out, dtype="float32")
    return x


def _trim(x: np.ndarray, thr=0.006):
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x, 0.0
    a = max(0, idx[0] - int(0.03 * SR)); b = min(len(x), idx[-1] + int(0.06 * SR))
    return x[a:b], a / SR


def estimate_words(text: str, dur: float) -> list[dict]:
    """Spread the duration over words by length, adding weight for punctuation pauses."""
    toks = WORD_RE.findall(text)
    w = []
    for t in toks:
        weight = len(re.sub(r"\W", "", t)) + 1.5
        if t[-1] in ",;:": weight += 2.5
        elif t[-1] in ".?!": weight += 4.5
        w.append(weight)
    tot = sum(w) or 1
    out, cur = [], 0.0
    for t, wt in zip(toks, w):
        d = dur * wt / tot
        # the pause belongs after the word: speech portion is shorter than the slot
        speech = d - (0.0 if t[-1] not in ",;:.?!" else min(0.25, d * 0.35))
        out.append({"w": t, "s": cur, "e": cur + speech})
        cur += d
    return out


# ---------- engines ----------
def _ensure_kokoro() -> tuple[Path, Path]:
    d = ROOT / "models"; d.mkdir(exist_ok=True)
    for f in KOKORO_FILES:
        p = d / f
        if not p.exists() or p.stat().st_size < 1_000_000:
            print(f"  downloading {f} (one time)...")
            urllib.request.urlretrieve(KOKORO_URL + f, p)
    return d / KOKORO_FILES[0], d / KOKORO_FILES[1]


_kokoro = None
def _kokoro_line(text, voice, speed):
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        m, v = _ensure_kokoro()
        _kokoro = Kokoro(str(m), str(v))
    s, sr = _kokoro.create(text, voice=voice, speed=speed, lang=LANG)
    path = ROOT / "work" / "_kokoro_tmp.wav"; path.parent.mkdir(exist_ok=True)
    sf.write(path, s, sr)
    x = _load_wav(path)
    x, lead = _trim(x)
    return x, estimate_words(text, len(x) / SR)


def _edge_line(text, voice, speed):
    import edge_tts
    rate = f"{int(round((speed - 1) * 100)):+d}%"
    mp3 = ROOT / "work" / "_edge_tmp.mp3"; mp3.parent.mkdir(exist_ok=True)

    async def go():
        comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
        words, audio = [], bytearray()
        async for ch in comm.stream():
            if ch["type"] == "audio": audio.extend(ch["data"])
            elif ch["type"] == "WordBoundary":
                s = ch["offset"] / 1e7; words.append({"w": ch["text"], "s": s, "e": s + ch["duration"] / 1e7})
        mp3.write_bytes(bytes(audio))
        return words
    words = asyncio.run(asyncio.wait_for(go(), timeout=45))
    if not words: raise RuntimeError("edge-tts returned no word boundaries")
    x = _load_wav(mp3)
    x, lead = _trim(x)
    for w in words: w["s"] = max(0, w["s"] - lead); w["e"] = max(w["s"] + 0.05, w["e"] - lead)
    return x, words


def _eleven_line(text, voice, speed):
    key = os.environ["ELEVENLABS_API_KEY"]
    body = json.dumps({"text": text, "model_id": os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2"),
                       "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.4}}).encode()
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps",
                                 data=body, headers={"xi-api-key": key, "Content-Type": "application/json"})
    j = json.loads(urllib.request.urlopen(req, timeout=60).read())
    mp3 = ROOT / "work" / "_eleven_tmp.mp3"; mp3.parent.mkdir(exist_ok=True)
    mp3.write_bytes(base64.b64decode(j["audio_base64"]))
    al = j["alignment"]; ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    words, cur, s0 = [], "", None
    for c, a, b in zip(ch, st, en):
        if c.isspace():
            if cur: words.append({"w": cur, "s": s0, "e": pb}); cur = ""
        else:
            if not cur: s0 = a
            cur += c; pb = b
    if cur: words.append({"w": cur, "s": s0, "e": pb})
    x = _load_wav(mp3)
    x, lead = _trim(x)
    for w in words: w["s"] = max(0, w["s"] - lead); w["e"] = max(w["s"] + 0.05, w["e"] - lead)
    return x, words


ENGINES = {"edge": _edge_line, "kokoro": _kokoro_line, "elevenlabs": _eleven_line}


def synthesize_line(text, engine, voice, speed):
    table = DEFAULT_VOICE_HI if LANG == "hi" else DEFAULT_VOICE
    return ENGINES[engine](text, voice or table[engine], speed)


def pick_engine(engine: str, probe_text="Testing.") -> str:
    if engine != "auto":
        return engine
    if os.environ.get("ELEVENLABS_API_KEY") and os.environ.get("USE_ELEVENLABS") == "1":
        return "elevenlabs"
    try:
        synthesize_line(probe_text, "edge", None, 1.0)
        return "edge"
    except Exception as e:
        print(f"  edge-tts unavailable ({type(e).__name__}); using offline Kokoro voice")
        return "kokoro"


# ---------- whole script ----------
PAD_LEAD, PAD_TAIL, MIN_SHOT = 0.10, 0.12, 1.8

def build_voice(shots: list[dict], engine: str, voice: str | None, speed: float, out_wav: Path):
    """Synthesize every line, lay them on a timeline, return (shot timings, total seconds)."""
    lines = []
    for sh in shots:
        x, words = synthesize_line(sh["text"], engine, voice, speed)
        lines.append((x, words))
    t = 0.0
    timings, chunks = [], []
    for x, words in lines:
        dur_line = len(x) / SR
        dur = max(MIN_SHOT, PAD_LEAD + dur_line + PAD_TAIL)
        timings.append({"start": t, "dur": dur, "line_start": t + PAD_LEAD, "words": [
            {"w": w["w"], "s": t + PAD_LEAD + w["s"], "e": t + PAD_LEAD + w["e"]} for w in words]})
        chunks.append((int((t + PAD_LEAD) * SR), x))
        t += dur
    total = t
    buf = np.zeros(int(total * SR) + SR // 2, dtype=np.float32)
    for off, x in chunks:
        buf[off:off + len(x)] += x
    peak = np.max(np.abs(buf)) or 1
    buf = buf / peak * 0.89
    sf.write(out_wav, buf, SR)
    return timings, total
