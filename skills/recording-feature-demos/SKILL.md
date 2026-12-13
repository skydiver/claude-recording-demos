---
name: recording-feature-demos
description: Use when the user asks to record a video, demo, screencast, walkthrough, or how-to video of a web app feature or flow (newly built or existing), with captions, voice, voice-over, narration, or audio, to attach to a pull request or share anywhere, using terminal-browser or the Chrome DevTools MCP
---

# Recording Feature Demos

Record a captioned MP4 of a web app, driven through terminal-browser or the Chrome DevTools MCP. An injected page overlay renders captions, click rings and highlight boxes, so the recording captures them. Narration is optional. File paths below are relative to this skill's base directory.

## Preflight (stop on any failure, no fallbacks)

Pick the browser, then read its reference. It holds the exact commands for Setup and Record:

| Check                                                                                        | Browser                                               |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `terminal-browser ls --json` lists a browser with `"inCurrentTab": true`                     | terminal-browser → `reference/terminal-browser.md`    |
| Otherwise, `mcp__chrome-devtools__screencast_start` exists (load via ToolSearch if deferred) | Chrome DevTools → `reference/chrome-devtools.md`      |
| Both                                                                                         | Ask with the Browser question in step 1               |
| Neither, but `which terminal-browser` succeeds                                               | Open one: `terminal-browser open <url> --split right` |
| Neither                                                                                      | Stop: the user opens terminal-browser or adds the MCP |

Then, for either browser:

- `which ffmpeg`. Missing: `brew install ffmpeg`.
- `curl -sI <url>` succeeds. Failing: ask for the URL or to start the dev server.

Captions come only from the overlay: ffmpeg `drawtext`/`subtitles` are often not compiled in, and GitHub ignores soft subtitle tracks.

## 1. Storyboard (approval REQUIRED before recording)

Source the flow:

- Feature built in this session: from the diff and conversation.
- Existing feature: from the user's description, then the relevant routes/components in the code and a snapshot of the running app.

If any row would lack a concrete start URL, action target, or visible result, ask before drafting. Use one AskUserQuestion with only the questions whose answers are still unknown:

| Header   | Question                  | Options                                                 |
| -------- | ------------------------- | ------------------------------------------------------- |
| Audience | Who is the video for?     | PR reviewers · Team/stakeholders · End users (how-to)   |
| Scope    | How much should it cover? | Happy path · Happy path + one edge case · Full tour     |
| Length   | How long?                 | Short (~20 s) · Medium (~45 s)                          |
| Start    | Which starting state?     | Current data · Specific account or data (user types it) |

Steps of the flow still unclear: ask in plain text. Then draft the storyboard. Present this table:

| #   | Caption (≤ 8 words) | Actions | Hold (minimum) |
| --- | ------------------- | ------- | -------------- |

Target 20–60 s. List the starting data the take needs. Ask before seeding or clearing persisted data.

To point viewers at a region (a form field, a row of buttons, a result), add a `Highlight <element(s)>` action: one red box spans every element listed. Use it for what deserves attention, not on every step.

Every element a scene clicks or highlights must already exist at the Setup snapshot: element ids are fixed before the take, so an item created mid-take can't be clicked. Seed such items in Setup; creating new ones on camera is fine as long as nothing clicks them later.

Then call AskUserQuestion once with exactly these questions and options. Add the Browser question only when Preflight found both:

| Header     | Question                   | Options                                                                                                                      |
| ---------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Storyboard | Record this storyboard?    | Approve · Revise                                                                                                             |
| Audio      | Captions only, or a voice? | Captions only · Captions + female voice (af_heart) · Captions + male voice (am_michael) · Captions + British voice (bf_emma) |
| Browser    | Which browser records it?  | terminal-browser (cursor shown, 1280×720) · Chrome DevTools (current window size)                                            |

Revise → update the table and ask again. Any voice option, or another Kokoro voice name typed in → follow `reference/narration.md` with that voice before step 2.

## 2. Setup (not recorded)

With the browser reference's commands:

1. Open or select the page, then reload for clean state.
2. Fix the video size (the reference says how), which gives `<width>`, the encode width in CSS pixels. Don't resize from here until the take ends.
3. Seed the starting data, then snapshot for element ids. Never guess them. Re-snapshot after any reload: ids change.
4. Inject `scripts/demo-overlay.js` unchanged. Re-running is safe; it works under strict CSP.
5. Smoke test: `__demo.caption('Test')`, then a screenshot. If the caption covers key UI, `__demo.position('top')`.
6. Pre-set scene 1's caption: `__demo.caption('…')`. `mark()` logs it at offset 0.

## 3. Record: one uninterrupted take

The whole take runs without model latency in between (the reference says how), in this order:

1. Start recording.
2. `__demo.mark()`
3. `__demo.hold(<scene 1 hold>)`, scene 1's actions, then per later scene:
   - `__demo.caption('…', <hold>)` sets the caption and resolves after the hold.
   - Actions by element id (click, fill, key press). For on-camera typing, click the input, then type key by key; fill sets the value instantly.
   - Highlight: `__demo.highlight(<targets>, <hold>)`; the box shows for the hold, then fades. Leave out the hold to keep it across later actions, then `__demo.clearHighlights()`. The reference says how to name targets.
   - `__demo.hold(2000)` on the result. Skip it when a transient state (toast) needs the next caption right away.
4. `__demo.caption('', 1000)`, then stop recording.

Copy the recording to the scratchpad as `raw.mp4`.

Hash or History API route changes keep the overlay. A full page load or reload mid-take wipes it: end the take there, re-snapshot, re-inject, continue. Wrong click or missed state: reset and re-record the whole take. Never splice.

## 4. Verify and encode

```bash
ffprobe -v error -show_entries format=duration -of csv=p=0 raw.mp4
ffmpeg -v error -y -i raw.mp4 -vf "fps=1,scale=320:-1,tile=6x10" -frames:v 1 sheet.png   # Read it
mkdir -p ~/Documents/Screencasts
ffmpeg -v error -y -i raw.mp4 -vf scale=<width>:-2 -c:v libx264 -crf 28 -preset slow \
  -pix_fmt yuv420p -movflags +faststart -an ~/Documents/Screencasts/<project>-<feature>-<YYYYMMDD>.mp4
```

The sheet holds one frame per second for up to 60 s; black cells are padding. It must show legible captions from the first frame and every key state. Click rings last 0.8 s and may fall between sampled frames.

With narration, replace the last command with `scripts/mix-narration.sh` (see the reference).

For a PR, the file must be < 10 MB (GitHub free-plan limit). Raw frames are `devicePixelRatio`× the page (2× on Retina), hence the scale back to `<width>`. Still over: a smaller width (e.g. 75% of `<width>`) or a shorter storyboard.

## 5. Report

Give the path, duration, size, and caption list. Never commit the file.

For a PR, ask before uploading: an attachment is visible to everyone who can see the PR. On approval, append it to the description with `gh pr edit <number> --attach <file>`, or post it as a comment with `gh pr comment <number> --attach <file>`. `--attach` needs `gh` ≥ 2.99.0 (`gh --version`). On older versions, the user drags the file into the description.

## Common Mistakes

| Mistake                          | Fix                                                 |
| -------------------------------- | --------------------------------------------------- |
| Long frozen opening              | Recording starts inside the uninterrupted take      |
| Captions vanish mid-video        | A navigation wiped the overlay. Re-inject after it. |
| Click fails with an unknown id   | A reload or re-render changed ids. Re-snapshot.     |
| Target created during the take   | It has no id yet. Seed it in Setup instead.         |
| `highlight` throws "no elements" | Targets named wrong; see the browser reference      |
| Overlay retyped with edits       | Inject the file contents unchanged                  |
