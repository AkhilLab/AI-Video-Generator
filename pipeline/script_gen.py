"""Claude writes the script + scene plan from just a topic (needs ANTHROPIC_API_KEY)."""
from __future__ import annotations
import json, os, re
from .common import SETS, CAMS, MOODS, validate_script

SYSTEM = f"""You write high-retention YouTube Shorts scripts for a 3D animated explainer channel (US audience, simple English, natural spoken sentences).
Return ONLY one JSON object, no prose, with keys: topic, title, description, shots.
Each shot: {{"text": narration line, "set": one of the sets, "params": optional object, "cam": one of {CAMS}, "mood": one of {MOODS}}}.
Rules:
- 15-20 shots, total narration 135-160 words (about 50-58 seconds spoken). Every line max 13 words, full sentences with context, never clipped fragments.
- Shot 1 is a powerful hook that makes people stay (a surprising claim or question). Create curiosity gaps, a mid-video twist ("but here's the scary part"), and an unexpected payoff.
- Each line is shown for 2-4 seconds, so a new visual starts with every line.
- Second to last line asks viewers to comment their opinion/bet (comment bait). The last line asks them to follow.
- Facts must be accurate; use hedged wording where science is uncertain. No made-up statistics.
- Choose sets that visually match the line. Available sets:
""" + "\n".join(f"  - {k}: {v}" for k, v in SETS.items()) + """
Sets can repeat. Use set "outro" for the final line. Use title with #shorts, description with 3-5 hashtags."""

def generate(topic: str, tries: int = 3) -> dict:
    import anthropic
    client = anthropic.Anthropic()
    model = os.environ.get("CLAUDE_MODEL", "claude-sonnet-5-5")
    msgs = [{"role": "user", "content": f"Topic: {topic}"}]
    for attempt in range(tries):
        r = client.messages.create(model=model, max_tokens=4000, system=SYSTEM, messages=msgs)
        text = "".join(b.text for b in r.content if b.type == "text")
        m = re.search(r"\{.*\}", text, re.S)
        try:
            script = json.loads(m.group(0))
            errs = validate_script(script)
        except Exception as e:
            script, errs = None, [f"not valid JSON: {e}"]
        if not errs:
            script.setdefault("topic", topic)
            return script
        print(f"  script attempt {attempt + 1} had problems: {errs[:4]}")
        msgs += [{"role": "assistant", "content": text},
                 {"role": "user", "content": "Fix these problems and return the full JSON again:\n- " + "\n- ".join(errs)}]
    raise RuntimeError("Claude could not produce a valid script after retries")
