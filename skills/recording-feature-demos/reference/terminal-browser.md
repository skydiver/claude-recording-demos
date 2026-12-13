# terminal-browser

Commands for Setup and Record when terminal-browser drives the browser. Every command is `terminal-browser action [--tab <id>] -- <command>` (agent-browser syntax). Pass the `--tab` id from `terminal-browser ls --json` on every call, so a tab the user switches to doesn't get the take. Overlay calls are `eval` expressions: `eval "__demo.caption('…')"`; `eval` awaits the promise they return.

## Setup

| Step        | Command                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| Page        | `open <url>` (or the tab already on it), then `reload`                                                        |
| Video size  | `set viewport 1280 720 2`: the video is the viewport, not the pane, at 2× for sharp frames. `<width>` is 1280 |
| Element ids | `snapshot -i` gives refs (`@e3`)                                                                              |
| Inject      | `printf '(%s)()' "$(cat scripts/demo-overlay.js)" \| terminal-browser action --tab <id> -- eval --stdin`      |
| Screenshot  | `screenshot <scratchpad>/check.png`, then Read it                                                             |

Without `set viewport`, the video is the pane's size at 1×, and resizing the pane mid-take distorts it.

## Highlight targets

`eval` can't receive refs, so `__demo.highlight` takes CSS selectors: `eval "__demo.highlight(['#email', 'form button'], 2000)"`. In Setup, check each selector with `get count '<selector>'`: it must match exactly the elements meant. Derive selectors from the page's markup (`get html`, ids, `data-testid`, labels), never guess them. `highlight` throwing "no elements" means a selector matched nothing.

## Record

Write the whole take as a JSON array of commands to `<scratchpad>/take.json`, then run it in one call, so nothing waits on the model between steps:

```bash
terminal-browser action --tab <id> -- batch --bail < <scratchpad>/take.json
```

```json
[
  ["record", "start", "/abs/scratchpad/raw.mp4", "--cursor"],
  ["eval", "__demo.mark()"],
  ["eval", "__demo.hold(1500)"],
  ["eval", "__demo.highlight(['#search'], 2000)"],
  ["click", "@e3"],
  ["click", "@e4"],
  ["press", "H"],
  ["wait", "80"],
  ["press", "i"],
  ["eval", "__demo.caption('Results appear', 2500)"],
  ["eval", "__demo.caption('', 1000)"],
  ["record", "stop"],
  ["eval", "JSON.stringify(__demo.timings())"]
]
```

| Step    | Command                                                                                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start   | `record start <absolute path>/raw.mp4 --cursor`: `--cursor` draws the pointer                                                                                                                                             |
| Actions | `click`, `fill`, `press` by ref. On-camera typing: `click` the input, then one `press <char>` per character with `wait 80` between (`Space` for spaces). `type`, `keyboard type` and `fill` insert the whole text at once |
| Stop    | `record stop` writes `raw.mp4` directly                                                                                                                                                                                   |
| After   | `set viewport 0 0` returns the page to the pane's size (the override survives reloads), then `terminal-browser action done` clears the agent indicator on the tab                                                         |

`--bail` stops the batch at the first failure, before `record stop`, so the recording keeps running: run `record stop` right away (and `set viewport 0 0` if you stop there), then fix the failing command (the output names it) and re-record the whole take. Refs come from the latest `snapshot -i` only: a reload renumbers them (`@e3` becomes `@e7`).
