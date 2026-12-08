# Speaks lines with Kokoro (Apache 2.0), on your own computer. sound.mjs calls it with the lines that have no file yet:
#   uv run --python 3.12 --with kokoro-onnx --with soundfile voice.py < lines.json
# lines.json: [{"text": "...", "voice": "af_heart", "speed": 1.1, "file": "voice/x.wav"}]
import json
import os
import sys
import urllib.request

import soundfile
from kokoro_onnx import Kokoro

home = os.path.expanduser("~/.cache/kokoro")
source = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
os.makedirs(home, exist_ok=True)
for name in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
    path = os.path.join(home, name)
    if not os.path.exists(path):
        print("Downloading", name, file=sys.stderr)
        urllib.request.urlretrieve(source + name, path + ".part")
        os.rename(path + ".part", path)

kokoro = Kokoro(os.path.join(home, "kokoro-v1.0.onnx"), os.path.join(home, "voices-v1.0.bin"))
for line in json.load(sys.stdin):
    samples, rate = kokoro.create(line["text"], voice=line["voice"], speed=line["speed"], lang="en-gb" if line["voice"][0] == "b" else "en-us")
    os.makedirs(os.path.dirname(line["file"]), exist_ok=True)
    soundfile.write(line["file"], samples, rate)
