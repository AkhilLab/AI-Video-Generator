"""Assemble the lecture parts into lecture/waves_class12.json (run: python lecture/build_script.py)."""
import json, sys, importlib
from pathlib import Path
here = Path(__file__).parent; sys.path.insert(0, str(here))
segs = []
for name in ["part1_em_waves", "part2_huygens_interference", "part3_ydse_diffraction"]:
    try: segs += importlib.import_module(name).SEGS
    except ModuleNotFoundError as e:
        if e.name != name: raise
        print("skipping missing", name)
out = {"title": "EM Waves and Wave Optics - CBSE Class 12", "chip": "CBSE CLASS 12", "lang": "hi", "segments": segs}
(here / "waves_class12.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(len(segs), "segments ->", here / "waves_class12.json")
