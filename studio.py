# Makes music and sounds from a description with Audio Studio (Stable Audio 3), on your own Mac. sound.mjs calls it with the ones that have no file yet:
#   ~/audio-studio-mcp/.venv/bin/python studio.py < sounds.json
# sounds.json: [{"kind": "music", "text": "...", "seconds": 20, "bpm": 120, "seed": 1, "file": "studio/x.flac"}], kind is music or sfx
import asyncio
import json
import sys
from pathlib import Path

from audio_studio_mcp import post
from audio_studio_mcp.backends.base import GenerationRequest
from audio_studio_mcp.backends.sa3_mlx import SA3MLXBackend
from audio_studio_mcp.prompts import prepare_prompt

sounds = [{**s, "file": Path(s["file"]).resolve()} for s in json.load(sys.stdin)]  # the model changes the folder we are in


async def main():
    for kind in ("music", "sfx"):  # one model at a time, and only the small ones: they also run on a Mac with 8 GB
        todo = [s for s in sounds if s["kind"] == kind]
        if not todo:
            continue
        studio = SA3MLXBackend(model="sm-" + kind)
        for s in todo:
            text, seconds = prepare_prompt(s["text"], kind, s["seconds"], s.get("bpm"))
            made = await studio.generate([s["seed"]], GenerationRequest(prompt=text, seconds=seconds))
            s["file"].parent.mkdir(parents=True, exist_ok=True)
            post.write(s["file"], post.peak_ceiling(made.audios[0], -1)[0], studio.sample_rate, "flac")
            print(f"{s['file'].name}: {made.wall_seconds:.0f} s", file=sys.stderr)
        await studio.unload()


asyncio.run(main())
