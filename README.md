# claude-recording-demos

A Claude Code plugin that records captioned MP4 demos of web app features — ready to drop into a pull request or share anywhere. Claude drafts a storyboard, drives and records the browser through [terminal-browser](https://terminal-browser.com/) or the Chrome DevTools MCP, burns in captions, click rings and highlight boxes via an injected page overlay, and optionally adds a local neural voice-over.

https://github.com/user-attachments/assets/42a3588d-1f86-4cad-92e0-bf64f50a3818

<p align="center"><sub>A TodoMVC walkthrough recorded with this plugin: storyboard approved first, captions and click rings burned in.<br/>19 s · 1720×1266 · 147 KB</sub></p>

---

## Install

```
claude plugin marketplace add skydiver/claude-plugins
claude plugin install recording-feature-demos@skydiver
```

---

## What you get

### Skills

| Skill                     | Triggers on                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `recording-feature-demos` | "Record a video / demo / screencast / walkthrough / how-to of …", with captions, voice-over or narration |

### Features

| Feature             | Details                                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Storyboard approval | Nothing is recorded until you approve a scene table (caption, actions, hold time).                                                |
| Burned-in captions  | Rendered by a page overlay, so they survive GitHub (which ignores soft subtitles). Works under strict CSP.                        |
| Two browsers        | terminal-browser whenever it is installed (opened if needed); the Chrome DevTools MCP when it isn't, or when you ask for Chrome.  |
| Click rings         | Every click gets an expanding ring, so it shows even where the recording has no cursor.                                           |
| Highlight boxes     | A red box around one or more elements points viewers at a region worth attention.                                                 |
| Optional narration  | Offline [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) TTS, or macOS `say` as fallback.                                    |
| PR-ready output     | H.264 MP4 (1280×720 in terminal-browser, the current window size in Chrome), sized to stay under GitHub's 10 MB attachment limit. |
| Self-verification   | A contact sheet (one frame per second) is checked for legible captions and every key state.                                       |

---

## Requirements

| Requirement                | Why                             | Setup                                                                                                                                                                                                 |
| -------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A browser (one of these)   | Drives and records the browser  | [terminal-browser](https://terminal-browser.com/) open in the terminal tab, or the Chrome DevTools MCP (current versions include `screencast_start`; older ones need `--experimentalScreencast=true`) |
| `ffmpeg`                   | Encoding, mixing, contact sheet | `brew install ffmpeg`                                                                                                                                                                                 |
| `uv` _(optional)_          | Runs Kokoro TTS for narration   | `brew install uv`. The ~340 MB model downloads to `~/.cache/kokoro` on first use, after you confirm.                                                                                                  |
| `gh` ≥ 2.99.0 _(optional)_ | Attaches the video to a PR      | `brew install gh`                                                                                                                                                                                     |

Example Chrome DevTools MCP config:

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest"]
    }
  }
}
```

---

## How it works

```mermaid
flowchart LR
    A["Preflight<br/>browser · ffmpeg · URL"] --> B["Storyboard<br/>you approve"]
    B --> C["Setup<br/>video size · inject overlay"]
    C --> D["Record<br/>one take, no gaps"]
    D --> E["Verify<br/>contact sheet"]
    E --> F["Encode<br/>± narration mix"]
    F --> G(["~/Documents/Screencasts/*.mp4"])
```

The whole take runs uninterrupted (one batch in terminal-browser, one message of tool calls in Chrome), so there's no model latency between steps and no frozen frames. Narration clips are generated before recording (so caption holds match speech length), then mixed in at each caption's recorded offset.

---

## Usage

Just ask, or call the skill directly:

> Record a demo of the new invite-user flow for the PR, with a voice-over.

```
/recording-feature-demos:recording-feature-demos the new invite-user flow
```

Claude drafts a storyboard like the one behind the demo above, and records only after you approve it:

| #   | Caption              | Actions                                        | Hold  |
| --- | -------------------- | ---------------------------------------------- | ----- |
| 1   | A simple todo app    | Show the two starting todos                    | 2.5 s |
| 2   | Add a new todo       | Click the input, type "Record a demo video", ⏎ | 1.5 s |
| 3   | Tick one off         | Toggle "Write the README"                      | 1.5 s |
| 4   | Filter by completed  | Click "Completed"                              | 2 s   |
| 5   | Back to active items | Click "Active"                                 | 2 s   |

Videos are saved to `~/Documents/Screencasts/` and never committed. For a PR, Claude asks first, then attaches the video with `gh pr edit --attach` (description) or `gh pr comment --attach` (comment). On `gh` older than 2.99.0, drag the file into the description instead.

---

## License

MIT
