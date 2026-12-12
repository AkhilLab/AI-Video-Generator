"""Align continuous narration audio (one or more files) to the lecture script and cut it into per-segment files.

python lecture/align_audio.py --first N --out DIR  audio1.mp3 [audio2.mp3 ...]
Files are joined in the order given. Cuts are chosen by dynamic programming: each sentence boundary is matched to a
real pause in the audio so that boundaries follow expected speaking-time proportions (words/syllables) as closely as possible.
Writes DIR/<NN>_<id>.wav and DIR/<NN>_<id>.json (sentence bounds in seconds, relative to the file).
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
SR = 24000

def load(files, gap=0.6):
    xs = []
    for f in files:
        tmp = Path("/tmp/_al.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(f), "-ac", "1", "-ar", str(SR), str(tmp)], check=True)
        x, _ = sf.read(tmp, dtype="float32"); xs += [x, np.zeros(int(gap * SR), np.float32)]
    return np.concatenate(xs[:-1])

def pauses(x, hop=0.01):
    h = int(hop * SR); n = len(x) // h
    env = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1))
    thr = 0.05 * np.percentile(env, 99)
    q = env < thr; out = []; i = 0
    while i < n:
        if q[i]:
            j = i
            while j < n and q[j]: j += 1
            if (j - i) * hop >= 0.10: out.append((i * hop, j * hop))
            i = j
        else: i += 1
    return out, env, hop

def weight(p):
    return len(re.findall(r"[aeiouy]+", p.lower())) + 1.5 * p.count(",") + 3.0

def align(x, weights, sigma=5.0, lam=1.5, force=None):
    ps, env, hop = pauses(x)
    nz = np.where(env > 0.05 * np.percentile(env, 99))[0]
    s0, s1 = nz[0] * hop, (nz[-1] + 1) * hop
    # leading/trailing pauses are not boundaries
    ps = [(a, b) for a, b in ps if a > s0 + 0.2 and b < s1 - 0.2]
    t = np.array([(a + b) / 2 for a, b in ps]); d = np.array([b - a for a, b in ps])
    w = np.array(weights, float); cum = np.cumsum(w)[:-1] / w.sum()
    # account for pause time: expected boundary positions proportional to weights
    e = s0 + cum * (s1 - s0)
    N, M = len(e), len(t)
    bonus = lam * np.minimum(d, 0.6) / 0.6
    dp = np.full((N, M), np.inf); bp = np.zeros((N, M), int)
    def pen(j):
        c = ((t - e[j]) / sigma) ** 2 - bonus
        if force and force[0] == j:
            m = np.full(M, np.inf); k = int(np.argmin(abs(t - force[1]))); m[k] = 0; c = c + m
        return c
    dp[0] = pen(0)
    for j in range(1, N):
        pm = np.minimum.accumulate(dp[j - 1]); arg = np.zeros(M, int); best = 0
        for i in range(M):
            if dp[j - 1][i] < dp[j - 1][best]: best = i
            arg[i] = best
        prev = np.concatenate([[np.inf], pm[:-1]]); pa = np.concatenate([[0], arg[:-1]])
        dp[j] = pen(j) + prev; bp[j] = pa
    i = int(np.argmin(dp[-1])); idx = [i]
    for j in range(N - 1, 0, -1): i = bp[j][i]; idx.append(i)
    idx = idx[::-1]
    cuts = [t[i] for i in idx]
    return s0, s1, cuts, float(dp[-1].min()), float(np.mean([abs(c - ee) for c, ee in zip(cuts, e)])), float(np.mean(d[idx]))

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("files", nargs="+"); ap.add_argument("--first", type=int, default=19); ap.add_argument("--join-after", type=int, help="section number where the 2nd file starts")
    ap.add_argument("--script", default=str(ROOT / "lecture/waves_class12_hinglish.json")); ap.add_argument("--out", required=True)
    a = ap.parse_args()
    from lecture import sentence_pieces
    d = json.load(open(a.script)); segs = d["segments"][:a.first]
    flat = []  # (seg_index, piece)
    for si, s in enumerate(segs):
        for ln in s["lines"]:
            for p in sentence_pieces(ln["hinglish"]): flat.append((si, p))
    x = load(a.files)
    L1 = len(load(a.files[:1])) / SR
    force = None
    if a.join_after:
        j = max(i for i, (sj, _) in enumerate(flat) if sj == a.join_after - 1)
        force = (j, L1 + 0.3)
    print(f"audio {len(x)/SR:.1f}s, {len(flat)} sentences")
    s0, s1, cuts, cost, err, pd = align(x, [weight(p) for _, p in flat], force=force)
    print(f"alignment cost {cost:.1f}, mean |cut-expected| {err:.2f}s, mean pause at cuts {pd:.2f}s")
    bounds = [s0] + cuts + [s1]
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    for si, s in enumerate(segs):
        k = [i for i, (sj, _) in enumerate(flat) if sj == si]
        a0, a1 = bounds[k[0]], bounds[k[-1] + 1]
        seg_b = [bounds[i] - a0 for i in k] + [a1 - a0]
        name = f"{si + 1:02d}_{s['id']}"
        sf.write(out / f"{name}.wav", x[int(a0 * SR): int(a1 * SR)], SR)
        (out / f"{name}.json").write_text(json.dumps({"bounds": seg_b}))
        print(f"  {name}: {a0:7.1f}-{a1:7.1f}s ({a1 - a0:.0f}s, {len(k)} sentences)")

if __name__ == "__main__": main()
