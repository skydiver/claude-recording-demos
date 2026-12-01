# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["kokoro-onnx>=0.4", "soundfile"]
# ///
"""Generate one WAV narration clip per scene with Kokoro (local neural TTS), printing each clip's duration.

Usage: uv run kokoro-tts.py <lines.tsv> <out_dir> [--voice af_heart] [--speed 1.0]
  lines.tsv: one "<scene id><TAB><narration text>" line per scene
  output:    one "<scene id><TAB><seconds><TAB><clip path>" line per scene
"""

import argparse
import sys
from pathlib import Path

import soundfile as sf
from kokoro_onnx import Kokoro

MODEL_DIR = Path.home() / ".cache" / "kokoro"
MODEL_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"
MODEL_FILES = ("kokoro-v1.0.onnx", "voices-v1.0.bin")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("lines")
    parser.add_argument("out_dir")
    parser.add_argument("--voice", default="af_heart")
    parser.add_argument("--speed", type=float, default=1.0)
    args = parser.parse_args()

    missing = [name for name in MODEL_FILES if not (MODEL_DIR / name).exists()]
    if missing:
        print(f"Kokoro model files missing in {MODEL_DIR}: {', '.join(missing)}", file=sys.stderr)
        print(f"Download (~340 MB, once): mkdir -p {MODEL_DIR} && cd {MODEL_DIR} && "
              + " && ".join(f"curl -sSLfO {MODEL_URL}/{name}" for name in missing), file=sys.stderr)
        return 1

    kokoro = Kokoro(str(MODEL_DIR / MODEL_FILES[0]), str(MODEL_DIR / MODEL_FILES[1]))
    if args.voice not in kokoro.get_voices():
        print(f"Unknown voice '{args.voice}'. Available: {', '.join(sorted(kokoro.get_voices()))}", file=sys.stderr)
        return 1

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    for line in Path(args.lines).read_text().splitlines():
        if not line.strip():
            continue
        scene, text = line.split("\t", 1)
        samples, sample_rate = kokoro.create(text, voice=args.voice, speed=args.speed, lang="en-us")
        clip = (out_dir / f"scene-{scene}.wav").resolve()
        sf.write(clip, samples, sample_rate)
        print(f"{scene}\t{len(samples) / sample_rate:.2f}\t{clip}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
