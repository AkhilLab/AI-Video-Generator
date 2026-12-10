"""Procedural cinematic background music (numpy/scipy). 100% free, royalty-free, no downloads.

Each shot carries a mood; consecutive shots with the same mood are merged into sections.
Sections are synthesized separately (pads + bass + rhythm + risers) and crossfaded.
"""
from __future__ import annotations
import numpy as np
from scipy.signal import butter, lfilter, sawtooth, fftconvolve
import soundfile as sf

SR = 44100
rng = np.random.default_rng(7)

def midi(n): return 440.0 * 2 ** ((np.asarray(n, dtype=float) - 69) / 12)

# root MIDI note, chord progression (semitone offsets from root), bpm, rhythm style, pad brightness (Hz), pad level
MOODS = {
    "tense":  dict(root=45, prog=[[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], bpm=96,  rhythm="heart",  cutoff=900,  pad=0.9),
    "wonder": dict(root=52, prog=[[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bpm=84,  rhythm="arp",    cutoff=2600, pad=0.7),
    "epic":   dict(root=43, prog=[[0, 7, 12], [-4, 3, 8], [-2, 5, 10], [-7, 0, 5]], bpm=110, rhythm="taiko",  cutoff=1800, pad=1.0),
    "dark":   dict(root=38, prog=[[0, 3, 6], [-1, 2, 6], [0, 3, 6], [-3, 0, 4]],  bpm=70,  rhythm="drone",  cutoff=650,  pad=1.0),
    "upbeat": dict(root=55, prog=[[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [-7, -3, 0]], bpm=118, rhythm="pop",    cutoff=3400, pad=0.7),
}

def lp(x, fc, order=2):
    b, a = butter(order, min(fc, SR * 0.45) / (SR / 2), "low"); return lfilter(b, a, x)

def hp(x, fc, order=2):
    b, a = butter(order, fc / (SR / 2), "high"); return lfilter(b, a, x)

def env_adsr(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na) ** 1.5
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e

def tone_pad(freqs, dur, cutoff):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.14):  # detuned voices = chorus-like width
            ph = rng.random() * 6.28
            y += sawtooth(2 * np.pi * f * (1 + det / 100) * t + ph) * 0.5 + np.sin(2 * np.pi * f * 0.5 * t + ph) * 0.4
    y = lp(y, cutoff) / (len(freqs) * 3)
    return y * env_adsr(n, min(1.2, dur * 0.4), min(1.4, dur * 0.4))

def kick(dur=0.4, f0=140, f1=42):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)

def noise_hit(dur=0.25, fc=4000, decay=18):
    n = int(dur * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), fc) * np.exp(-t * decay)

def pluck(freq, dur=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t) * np.exp(-t * 9)
    return y * np.exp(-t * 6)

def place(buf, snd, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    j = min(len(buf), i + len(snd)); buf[i:j] += snd[:j - i] * gain

def reverb(x, secs=1.8, mix=0.28):
    n = int(secs * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 3.2)
    ir = lp(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
    wet = fftconvolve(x, ir)[:len(x)]
    return x * (1 - mix) + wet * mix

def riser(dur):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    y = rng.standard_normal(n)
    y = lp(y, 500) * (1 - t) + hp(y, 1500) * t  # brightening sweep
    return y * t ** 2.2 * 0.5

def section(mood, dur):
    m = MOODS[mood]; n = int(dur * SR)
    beat = 60.0 / m["bpm"]; bar = beat * 4
    out = np.zeros(n)
    # pad + bass follow the chord progression, one chord per bar (or two beats of bars for slow moods)
    t0, k = 0.0, 0
    while t0 < dur:
        ch = m["prog"][k % len(m["prog"])]
        d = min(bar, dur - t0) + 0.5
        notes = [m["root"] + 12 + c for c in ch]
        pad = tone_pad(midi(notes), d, m["cutoff"])
        place(out, pad, t0, 0.55 * m["pad"])
        bass = np.sin(2 * np.pi * midi(m["root"] - 12 + ch[0]) * np.arange(int(d * SR)) / SR) * env_adsr(int(d * SR), 0.05, 0.4)
        place(out, bass, t0, 0.5)
        t0 += bar; k += 1
    r = m["rhythm"]; nb = int(dur / beat) + 1
    scale = [0, 2, 3, 5, 7, 8, 10, 12] if mood in ("tense", "dark", "epic") else [0, 2, 4, 7, 9, 12, 14, 16]
    for b in range(nb):
        t = b * beat
        if r == "heart" and b % 2 == 0:
            place(out, kick(0.35, 90, 38), t, 0.55); place(out, kick(0.3, 80, 36), t + beat * 0.32, 0.38)
        elif r == "taiko":
            place(out, kick(0.5, 110, 36), t, 0.85 if b % 4 == 0 else 0.5)
            if b % 2 == 1: place(out, noise_hit(0.22, 1800, 20), t, 0.22)
            if b % 4 == 3: place(out, kick(0.4, 150, 55), t + beat * 0.5, 0.4)
        elif r == "drone":
            if b % 8 == 0: place(out, kick(1.2, 70, 28), t, 0.8)
            if b % 2 == 0: place(out, noise_hit(0.06, 6000, 70), t, 0.10)  # clock-like ticking
        elif r == "arp":
            for s in range(2):
                note = m["root"] + 24 + scale[(b * 2 + s * 3) % len(scale)]
                place(out, pluck(midi(note), 0.7), t + s * beat / 2, 0.28)
        elif r == "pop":
            place(out, kick(0.3, 130, 48), t, 0.6)
            place(out, noise_hit(0.08, 7000, 45), t + beat / 2, 0.18)
            if b % 2 == 1: place(out, noise_hit(0.18, 2200, 22), t, 0.2)
            note = m["root"] + 24 + scale[(b * 3) % len(scale)]
            place(out, pluck(midi(note), 0.4), t + beat / 2, 0.22)
    return reverb(out)

def merge_sections(shots):
    secs = []
    for s in shots:
        mood = s.get("mood", "wonder")
        if secs and secs[-1]["mood"] == mood:
            secs[-1]["end"] = s["start"] + s["dur"]
        else:
            secs.append({"mood": mood, "start": s["start"], "end": s["start"] + s["dur"]})
    merged = []
    for s in secs:  # fold very short sections into the previous one
        if merged and s["end"] - s["start"] < 4.0:
            merged[-1]["end"] = s["end"]
        else:
            merged.append(s)
    return merged

def render_music(shots, total, out_wav, xf=1.0):
    secs = merge_sections(shots)
    N = int((total + 1.0) * SR)
    mix = np.zeros(N)
    for i, s in enumerate(secs):
        a = s["start"]; b = s["end"] + (xf if i < len(secs) - 1 else 1.0)
        x = section(s["mood"], b - a)
        e = np.ones(len(x))
        if i > 0: nf = min(len(x), int(xf * SR)); e[:nf] = np.sin(np.linspace(0, np.pi / 2, nf))
        if i < len(secs) - 1: nf = min(len(x), int(xf * SR)); e[-nf:] = np.cos(np.linspace(0, np.pi / 2, nf))
        place(mix, x * e, a)
        if i < len(secs) - 1:  # riser leading into the mood change
            rs = riser(1.6); place(mix, rs, s["end"] - 1.2, 0.5)
    # opening impact + gentle fade out
    place(mix, kick(1.4, 90, 30), 0.0, 0.9); place(mix, noise_hit(0.6, 900, 5), 0.0, 0.25)
    fade = int(1.5 * SR); total_end = int(total * SR)
    mix[total_end:] = 0
    mix[max(0, total_end - fade):total_end] *= np.linspace(1, 0, min(fade, total_end))
    mix = hp(mix, 30)
    mix = np.tanh(mix * 1.1)
    mix = mix / (np.max(np.abs(mix)) or 1) * 0.8
    st = np.stack([mix, np.roll(mix, int(0.012 * SR))], axis=1)  # tiny Haas delay for stereo width
    sf.write(out_wav, st.astype(np.float32), SR)
    return secs
