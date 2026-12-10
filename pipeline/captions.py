"""Word-synced animated captions as an ASS subtitle file (burned in by FFmpeg)."""
from __future__ import annotations
import re

HIGHLIGHT = "&H4DE1FF&"   # ASS uses BGR: this is #FFE14D (yellow)
HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,9,3,2,60,60,610,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def ts(t: float) -> str:
    t = max(0.0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def clean(w: str) -> str:
    return w.upper().replace("{", "").replace("}", "").replace("\\", "")

def group_words(words, max_words=3, max_chars=15):
    groups, cur = [], []
    for w in words:
        cur.append(w)
        chars = sum(len(x["w"]) + 1 for x in cur)
        end_punct = re.search(r"[.,;:?!]$", w["w"])
        if len(cur) >= max_words or chars >= max_chars or end_punct:
            groups.append(cur); cur = []
    if cur: groups.append(cur)
    return groups

def build_ass(shots_words: list[list[dict]], total: float) -> str:
    events = []  # [start, end, text]
    for words in shots_words:
        for g in group_words(words):
            for i, w in enumerate(g):
                start = w["s"]
                end = g[i + 1]["s"] if i + 1 < len(g) else min(w["e"] + 0.18, total)
                parts = []
                for j, x in enumerate(g):
                    t = clean(x["w"])
                    parts.append(("{\\c" + HIGHLIGHT + "}" + t + "{\\c&HFFFFFF&}") if j == i else t)
                pop = "{\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}" if i == 0 else ""
                events.append([start, end, pop + " ".join(parts)])
    events.sort(key=lambda e: e[0])
    for a, b in zip(events, events[1:]):   # never let two captions show at once
        a[1] = min(a[1], b[0])
    out = [HEADER] + [f"Dialogue: 0,{ts(s)},{ts(e)},Cap,,0,0,0,,{t}" for s, e, t in events if e > s]
    return "\n".join(out) + "\n"
