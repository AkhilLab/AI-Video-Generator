# AI Video Generator

Give it a topic, get a finished 45-60 second vertical (1080x1920) YouTube Short with 3D animated characters, narration, music and word-synced captions. The whole stack is free.

```
topic -> Claude script + shot plan -> narration (word timings) -> 3D render -> music -> captions -> FFmpeg -> QC -> .mp4
```

## What is free and what is not

| Stage | Tool | Cost |
|---|---|---|
| Script + scene plan | Claude API (optional) | Paid, about $0.10 per video. **Skip it** by passing `--script` with a ready JSON (see `examples/`). |
| Narration | `edge-tts` (Microsoft neural US voices, real word timings) with automatic fallback to Kokoro (offline, Apache-2.0) | Free |
| 3D animation | Three.js + headless Chromium, characters and sets generated in code, no downloaded assets | Free |
| Music | Procedural synth in `pipeline/music.py` (numpy), one cohesive track with a section per mood | Free, no licensing issues |
| Captions | ASS subtitles burned in by FFmpeg | Free |
| Assembly, loudness, QC | FFmpeg / ffprobe | Free |
| Automation | GitHub Actions (free minutes on public repos) | Free |

Optional paid upgrade: set `ELEVENLABS_API_KEY` and `USE_ELEVENLABS=1` to use ElevenLabs narration. ElevenLabs needs a paid plan for API access and commercial use.

## Run it

Requirements: Python 3.11+, Node 20+, FFmpeg, and the DejaVu font.

```bash
pip install -r requirements.txt
npm install && npx playwright install --with-deps chromium

# render the bundled example (no API key needed)
python make.py --script examples/why_sun_hasnt_swallowed_earth.json

# let Claude write the script from just a topic
export ANTHROPIC_API_KEY=sk-ant-...
python make.py --topic "why hasn't the Sun swallowed the Earth yet"
```

Output: `output/<slug>.mp4` plus `output/<slug>.report.json` (QC results). Intermediate files are in `work/<slug>/`.

Useful flags: `--tts auto|edge|kokoro|elevenlabs`, `--voice <name>`, `--fps 30`, `--stills` (save a preview frame per shot), `--skip-render` (reuse the last render and only redo audio/captions/assembly).

Rendering is software WebGL, so no GPU is needed: about 3 minutes for a 58 s video on 2 CPU cores.

### On GitHub

Actions tab, then **Make video**, then **Run workflow**. Add an `ANTHROPIC_API_KEY` repository secret to use the topic input; leave the topic empty to render the example. The video is attached to the run as an artifact.

## How it works

1. **Script** (`pipeline/script_gen.py`): Claude returns JSON: 15-20 shots, each with a narration line, a 3D `set`, a camera move and a `mood`. The script is validated (word count, line length, known sets) and retried with the errors if it fails.
2. **Narration** (`pipeline/tts.py`): one clip per line. Shot length = line length, so the visual changes with every sentence (2-4 s). If the total falls outside 50-58 s, the voice speed is adjusted automatically.
3. **3D render** (`render/`): `render.js` steps `engine.js` frame by frame in headless Chromium and pipes frames to FFmpeg. Characters are rigged procedurally (kid, Earth/Sun "buddies" with faces) and animated per shot.
4. **Music** (`pipeline/music.py`): moods are merged into sections (pads, bass, rhythm, risers), crossfaded, and ducked under the voice at assembly.
5. **Captions** (`pipeline/captions.py`): 1-3 word groups, the spoken word highlighted.
6. **Assembly + QC** (`pipeline/assemble.py`, `pipeline/qc.py`): mix, loudness-normalize to about -14 LUFS, burn captions, then check duration, resolution, audio, loudness, black frames and captions.

## Extending it

- **New topics that need new visuals:** add a function to `SETS` in `render/web/engine.js` and describe it in `SETS` in `pipeline/common.py` so Claude can use it. Claude only picks from this menu, which is what keeps output reliable.
- **New characters or animations:** `makeKid` / `animateKid` and `makeBuddy` in the engine.
- **New moods:** `MOODS` in `pipeline/music.py`.

## Known limitations

- With the offline Kokoro voice, word timings for captions are estimated, so highlights can drift by a fraction of a second. `edge-tts` and ElevenLabs give real timings.
- The current set library is space-themed (Sun, Earth, orbits, a kid narrator). Topics outside that need new sets.
- Upload to YouTube is not automated; download the video from `output/` or the Actions artifact.
- Claude-written scripts should be fact-checked before publishing.
