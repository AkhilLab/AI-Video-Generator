"""Tiny helpers to write the lecture script in Python (raw strings keep LaTeX readable)."""
def L(say, show=None, anim=None):
    d = {"say": say}
    if show is not None: d["show"] = show
    if anim: d["anim"] = anim
    return d

def seg(id, scene, params, lines, chip=None, teacher=None, hold=None):
    d = {"id": id, "scene": scene, "params": params, "lines": lines}
    if chip: d["chip"] = chip
    if teacher: d["teacher"] = teacher
    if hold is not None: d["hold"] = hold
    return d

CH8 = "CH 8 · EM WAVES"
CH10 = "CH 10 · WAVE OPTICS"
