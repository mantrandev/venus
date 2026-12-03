# Venus design system

All sizes, colours and durations in the UI come from tokens in `src/styles/tokens.css`. `src/styles/app.css` uses the tokens and holds no raw values for the things a token covers.

Live reference: open `docs/design/design-system.html` in a browser. It loads the app's own CSS, so it cannot drift from the app.

## Rules

1. Use a token. If no token fits, the design is off the grid: pick the nearest token before adding one.
2. Spacing uses the ten `--space-*` steps: 2, 4, 6, 8, 12, 16, 20, 24, 32, 40.
3. Controls have three heights: `--control-xs` 24, `--control-s` 28, `--control-m` 32.
4. Toolbar actions are icon buttons at `--control-m` with an `--icon-l` icon and a tooltip that names the action and its key.
5. The top bar of every pane is `--bar-h` (52), so the three panes line up.
6. Type uses the seven `--text-*` sizes and weights 400, 600, 700.
7. Colour is by role (`--bg-*`, `--text*`, `--accent`, `--status-*`, `--danger`), never a hex value in a component.
8. Status always shows its glyph. Colour alone is not enough.
9. One accent colour. It marks selection, focus and pin.
10. Motion uses `--dur-fast`, `--dur`, `--dur-slow` with `--ease`. Nothing runs longer than 200 ms.
11. Every interactive element has a visible focus state and is a real `<button>` or `<input>`.
12. Both themes must be checked for every change.

## Token groups

| Group | Tokens | Notes |
| --- | --- | --- |
| Type | `--text-xs` 11, `-s` 12, `-m` 13, `-l` 15, `-xl` 17, `-2xl` 21, `-title` 26, `--editor-font` 13 | `--editor-font` is user adjustable |
| Space | `--space-1` to `--space-10` | 2, 4, 6, 8, 12, 16, 20, 24, 32, 40 |
| Control | `--control-xs` 24, `-s` 28, `-m` 32 | Height, and width for square buttons |
| Rows and bars | `--row-h` 30, `--palette-row-h` 36, `--foot-h` 44, `--bar-h` 52 | |
| Icon | `--icon-s` 14, `-m` 16, `-l` 18 | Inline, row, toolbar |
| Radius | `--radius-xs` 4, `-s` 6, `-m` 8, `-l` 12, `-full` | Badge, row and button, field and card, palette, chip |
| Motion | `--dur-fast` 120 ms, `--dur` 160 ms, `--dur-slow` 200 ms, `--ease` | |
| Layout | `--sidebar-w` 240, `--list-w` 320, `--traffic-inset` 80, `--ed-inset` 16 | The traffic inset keeps macOS window buttons clear. `--ed-inset` is the side padding of the editor column |
| Colour | `--bg-sidebar`, `--bg-list`, `--bg-editor`, `--bg-raised`, `--bg-hover`, `--bg-selected`, `--border`, `--text`, `--text-2`, `--text-3`, `--accent`, `--accent-soft`, `--accent-text`, `--code-bg`, `--syn-*`, `--status-*`, `--danger` | Each has a dark and a light value |

## Not yet on tokens

- The CodeMirror theme in `src/components/MarkdownEditor.tsx` (editor padding, find bar sizes) still has raw values.
- The Markdown preview's typographic rhythm (margins of 10, 14 and 18 px) is its own scale.
- A few one-off dimensions in `app.css`: palette width, menu width, checkbox size, caret size.
