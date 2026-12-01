# claude-recording-demos

A Claude Code plugin that records captioned MP4 demos of web app features — ready to drop into a pull request or share anywhere. Claude drafts a storyboard, drives the browser through the Chrome DevTools MCP screencast, burns in captions and click rings via an injected page overlay, and optionally adds a local neural voice-over.

---

## Install

```
claude plugin marketplace add skydiver/claude-recording-demos
claude plugin install recording-feature-demos@recording-feature-demos
```

---

## What you get

### Skills

| Skill                     | Triggers on                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `recording-feature-demos` | "Record a video / demo / screencast / walkthrough / how-to of …", with captions, voice-over or narration |

### Features

| Feature             | Details                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------- |
| Storyboard approval | Nothing is recorded until you approve a scene table (caption, actions, hold time).                         |
| Burned-in captions  | Rendered by a page overlay, so they survive GitHub (which ignores soft subtitles). Works under strict CSP. |
| Click rings         | CDP screencasts don't capture the cursor; every click gets an expanding ring instead.                      |
| Optional narration  | Offline [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) TTS, or macOS `say` as fallback.             |
| PR-ready output     | H.264 MP4 at your current window size, sized to stay under GitHub's 10 MB attachment limit.                              |
| Self-verification   | A contact sheet (one frame per second) is checked for legible captions and every key state.                |

---

## Requirements

| Requirement                | Why                             | Setup                                                                                                |
| -------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Chrome DevTools MCP        | Drives and records the browser  | Add `--experimentalScreencast=true` to its args (enables `screencast_start`/`screencast_stop`)       |
| `ffmpeg`                   | Encoding, mixing, contact sheet | `brew install ffmpeg`                                                                                |
| `uv` _(optional)_          | Runs Kokoro TTS for narration   | `brew install uv`. The ~340 MB model downloads to `~/.cache/kokoro` on first use, after you confirm. |
| `gh` ≥ 2.99.0 _(optional)_ | Attaches the video to a PR      | `brew install gh`                                                                                    |

Example MCP config:

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest", "--experimentalScreencast=true"]
    }
  }
}
```

---

## How it works

```mermaid
flowchart LR
    A["Preflight<br/>MCP · ffmpeg · URL"] --> B["Storyboard<br/>you approve"]
    B --> C["Setup<br/>current window · inject overlay"]
    C --> D["Record<br/>one message, no gaps"]
    D --> E["Verify<br/>contact sheet"]
    E --> F["Encode<br/>± narration mix"]
    F --> G(["~/Documents/Screencasts/*.mp4"])
```

The whole take runs as a single sequence of tool calls, so there's no model latency between steps and no frozen frames. Narration clips are generated before recording (so caption holds match speech length), then mixed in at each caption's recorded offset.

---

## Usage

Just ask:

> Record a demo of the new invite-user flow for the PR, with a voice-over.

Videos are saved to `~/Documents/Screencasts/` and never committed. For a PR, Claude asks first, then attaches the video with `gh pr edit --attach` (description) or `gh pr comment --attach` (comment). On `gh` older than 2.99.0, drag the file into the description instead.

---

## License

MIT
