# Chrome DevTools MCP

Commands for Setup and Record when the Chrome DevTools MCP drives the browser. The MCP launches its own Chrome (separate profile) unless its args attach it to another one.

`screencast_start`/`screencast_stop` are built into current chrome-devtools-mcp. Missing: the user updates it (`npx chrome-devtools-mcp@latest`); old versions need `--experimentalScreencast=true` in the MCP args.

Every call takes the `pageId` from `new_page`/`list_pages`. Overlay calls are `evaluate_script` functions: `() => __demo.caption('…')`.

## Setup

| Step        | Command                                                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page        | `new_page` or `select_page`, then `navigate_page` with `type: reload`                                                                                                               |
| Video size  | Never call `resize_page`: the video keeps the current window size. `() => window.innerWidth` is `<width>`                                                                           |
| Element ids | `take_snapshot` gives uids                                                                                                                                                          |
| Inject      | Read `scripts/demo-overlay.js` and pass its contents unchanged, inline, as the `evaluate_script` `function`. Never `sourcePath`: files outside the MCP workspace roots are rejected |
| Screenshot  | `take_screenshot`                                                                                                                                                                   |

## Record

Tool calls in one message run sequentially without model latency in between, so the whole take goes in a single message:

| Step      | Command                                                                                    |
| --------- | ------------------------------------------------------------------------------------------ |
| Start     | `screencast_start` without `filePath` (paths outside the MCP workspace roots are rejected) |
| Actions   | `click`, `fill`, `press_key` by uid; on-camera typing: `click` the input, then `type_text` |
| Highlight | `(a, b) => __demo.highlight([a, b], <hold>)` with the uids in `args`                       |
| Stop      | `screencast_stop`; copy the file it reports to `raw.mp4`                                   |

Highlight targets are uids passed in `args`, never written inline: the function receives the elements. `highlight` throwing "no elements" means the uids were missing from `args`.
