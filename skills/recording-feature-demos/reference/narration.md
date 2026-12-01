# Narration

Optional voice-over generated locally and mixed in after recording. Captions stay: reviewers often watch muted.

## 1. Script

Add a Narration column to the approved storyboard: one short spoken sentence per scene. It may repeat the caption or expand it. Keep each under ~4 s spoken. Write `lines.tsv` to the scratchpad, one `<scene number><TAB><narration>` line per scene.

## 2. Engine

| Engine           | When                                       | Quality            |
| ---------------- | ------------------------------------------ | ------------------ |
| Kokoro (default) | `which uv` succeeds                        | Near-human, neural |
| macOS `say`      | No `uv`, or the user declines the download | Robotic            |

Kokoro runs offline. Its model (~340 MB) lives in `~/.cache/kokoro`. If it's missing, the script prints the download command: tell the user the size, then run it.

Voice: the one chosen in the Audio question. An unknown name makes the script list every available voice.

## 3. Clips (before recording)

Kokoro:

```bash
uv run scripts/kokoro-tts.py lines.tsv clips --voice af_heart
```

It prints `<scene><TAB><seconds><TAB><clip path>` per scene. The first run takes ~30 s to set up its environment.

`say` fallback: per scene, `say -v "<voice>" -o clips/scene-N.aiff "<narration>"`, then `ffprobe -v error -show_entries format=duration -of csv=p=0 clips/scene-N.aiff`. Voice: the first match of `say -v '?' | grep -E 'Premium|Enhanced'`, else `Samantha`.

Set each scene's caption hold to at least the clip duration + 300 ms, so the action never starts before the voice ends.

## 4. Timings (after `screencast_stop`)

`() => __demo.timings()` returns `[{ text, offsetMs }]`: each caption's offset from `__demo.mark()`. Write one line per scene to `timings.tsv`:

```
0	/abs/path/clips/scene-1.wav
4120	/abs/path/clips/scene-2.wav
```

Format: `<offsetMs><TAB><clip path>`.

## 5. Mix and encode

```bash
bash scripts/mix-narration.sh raw.mp4 timings.tsv <width> ~/Documents/Screencasts/<project>-<feature>-<YYYYMMDD>.mp4
```

This replaces the plain encode command. It scales to `<width>` (from Setup), places each clip at its offset, and cuts the audio at the video's end.

Verify: `ffprobe -v error -show_entries stream=codec_type -of csv=p=0 <output>` lists both `video` and `audio`.
