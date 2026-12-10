"""Final FFmpeg assembly: video + voice + ducked music + burned-in captions -> 1080x1920 MP4."""
from __future__ import annotations
from pathlib import Path
from .common import run

def assemble(video, voice, music, ass, out, total, workdir: Path):
    # run inside workdir so the subtitles filter gets a simple relative path
    rel = lambda p: str(Path(p).resolve().relative_to(workdir.resolve())) if Path(p).resolve().is_relative_to(workdir.resolve()) else str(p)
    fc = (
        "[2:a]volume=0.30[m0];"
        "[1:a]asplit=2[v][vk];"
        "[m0][vk]sidechaincompress=threshold=0.02:ratio=9:attack=15:release=450:makeup=1[md];"
        "[v][md]amix=inputs=2:duration=first:normalize=0:dropout_transition=0[a0];"
        "[a0]loudnorm=I=-14:TP=-1.5:LRA=11,apad[a];"
        f"[0:v]ass={rel(ass)}[v]"
    )
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", rel(video), "-i", rel(voice), "-i", rel(music),
           "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}",
           "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30",
           "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-movflags", "+faststart", str(Path(out).resolve())]
    run(cmd, cwd=workdir)
