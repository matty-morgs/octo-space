# Chat · stress tests

Live: https://matty-morgs.github.io/octo-space/chat-balance/ (v2) · v1: https://matty-morgs.github.io/octo-space/chat-balance/v1.html

## v2 · agent-heavy room (index.html)

The main page is the Release train room: 26 messages, 24 from agents, with As today / Proposed / Proposed + bubbles. Source: [AG2] Product page "↳ Chat / Agent-heavy room · stress test v2" (`2463:2`). The room script lives in `v2/room.json` and in a hidden text node on that page (`2464:37`).

`index.html` is generated: edit `tools/page.template.html` (markup, CSS, script) and `tools/notes.html` (the notes under the prototypes), then run `python3 tools/build_page.py`, which inlines `v3/layout.json`.

### Switches

Version, Standard / Liquid glass, Light / Dark, room icons on / off, sidebar open / closed (button, or S / [), Both / Desktop / Mobile. They all combine and the URL keeps them (`mode`, `glass`, `theme`, `icons`, `sidebar`, `show`). D flips the theme, I the room icons.

- **Standard** (frames at y 5200, dark at y 7600): flat and docked. The chat is edge to edge on Surface/Container, the sidebar sits on Background/Container. No divider, no card outline, no header hairline.
- **Liquid glass** (frames at y 6400, dark at y 8800): chat full-bleed with no card or border, sidebar / rail floating over it as glass (light glass has a fine dark hairline), header as glass pills (round sidebar button far left, room, actions, panels), floating composer, glass jump pill that keeps its tint.
- **Dark**: the frames use the library's Color collection in Dark mode (explicit variable mode on the frame). Mention tint is Accent/Container in both themes.
- **Sidebar**: closing slides the sidebar off to the left (0.24s) while the chat's left edge follows; the rail fades in. The chat keeps its narrow render while growing and swaps to the wide one at the end (and to narrow first when it shrinks).

- **Text size / line spacing** (Proposed only): `size` s/m/l = desktop 14/15/16 (phone 15/16/17), `lead` tight/std/rel = −2 / 0 / +2px from standard (desktop 14/22, 15/23, 16/24). Only layers named “Message” change. Renders: `desk_tl_proposed_<size>-<lead>(_open)(_wide)`, `mob_tl_proposed_<size>-<lead>(_open)`; 14 · standard is the base render. Wide layouts can differ from narrow at larger sizes, so they have their own `_wide` keys in `v3/layout.json`, and the page rebuilds (keeping open messages) when the width changes.

### Renders (`v3/img/light|dark/`, all 2×)

Desktop is built from layers, so the sidebar can slide and the chat can change width:

| File | What | Placed at |
|---|---|---|
| `nav_std_on|off` | sidebar contents (flat) | 0,0 · 343×1024 |
| `nav_liq_on|off` | sidebar contents without the sidebar button (liquid) | 8,8 · 327×1008, on CSS glass |
| `rail_std`, `rail_liq` | nav rail with / without the expand button | 0,0 · 64×1008 / 6,8 · 52×1008 |
| `hdr_std_l|r` | room header, left part and right part (right-anchored) | panel 0,0 |
| `hdr_liq_l|r` | glass header pill contents; CSS draws the capsules | panel 0,0 |
| `pill_today|proposed` | jump pill contents; CSS draws the fill / glass and tint | centred, top 76 (liquid 66) |
| `comp_l`, `comp_r`, `hint` | composer contents (left, send) and the hint line; CSS draws the box | panel 24,872 (liquid 878) |
| `desk_tl_<mode>(_open)(_wide)` | timelines, 1039 or 1318 wide | panel 24,0 |
| `mob_base`, `mob_ovl_*`, `mob_ovl_liquid_*` | phone chrome (opaque base, matted overlays) | 0,0 |
| `mob_tl_<mode>(_open)` | phone timelines | 1,1 |

`v3/layout.json` holds each timeline's group tops and its Show more / agent-run controls (same for both widths and both themes).

### Re-exporting

- Layers that sit on glass or on CSS backgrounds are matted: lay the clones out on one board, render it on white and on black (`get_screenshot` of the board after `rescale(2)`), crop and run the matte (`tools/matte.py`). For dark, put the clones in a frame with the Color collection set to Dark.
- Timelines: clone Messages / Timeline, top padding 0, hug height, fill bound to Surface/Container, explicit Color mode (and Platform = Mobile for phone clones, or the text wraps at desktop sizes), then `rescale(2)`. Read sizes and positions in a later call: values read in the same script as `rescale` are stale.
- Wide desktop timelines: pin every Message/Quote card to its narrow width so the layout matches the narrow render.
- Phone layout data: read group tops and controls from the 2× clones and halve them (the 2× render wraps a little differently from the 1× frame).
- Type variants: clone first, then retype in a separate call (some instance layers are not reachable in the same call as the clone): unbind fontSize on each “Message” text, set size and line height per range, then `rescale(2)`. Timeline renders are palette-compressed with `imagequant` (256 colours) to keep the repo small.
- Delete the scratch copies from the Figma page afterwards.

The first stress test (UI bugs room) is kept as `v1.html`.

This page is the standing stress test for the chat. It shows a busy, real room on desktop and mobile. Update it whenever chat or app changes land.

## Source of truth

Everything is built in Figma from the s.space library:

- File: [AG2] Product (`4xXN58n1Ny9zfdxPBBctIk`)
- Page: "↳ Chat / Visual balance · stress test (UI bugs)" (`2367:9656`)

| Frame | Node | Used for |
|---|---|---|
| Desktop · UI bugs (stress test) | `2367:9657` | `desk_base.png`, `desk_header.png`, `desk_timeline.png` (from Messages `2367:9818`) |
| Mobile · chat list | `2371:294` | `list.png` |
| Mobile · UI bugs room (stress test) | `2372:527` | `mob_base.png`, `mob_header.png`, `mob_timeline.png` (from Timeline `2372:530`) |
| Mobile · UI bugs room · liquid glass | `2381:861` | `mob_base_liquid.png`, `mob_overlay_liquid.png` |
| Desktop · UI bugs · liquid glass | `2381:1276` | `desk_base_liquid.png`, `desk_composer_liquid.png` |

The two liquid frames keep their own copies of the timeline. When you change messages, change all four frames, keeping the same message order.

## Re-exporting

All images are 2× renders.

- **Timelines:** clone the Messages or Timeline frame. Set the top padding to 0, hug the height, give it a white fill, turn clipping off and `rescale(2)`. Screenshot it with `maxDimension` at least as large as its longest edge.
- **Overlays** (header, composer, liquid capsules) must be transparent:
  1. Render the copy twice, once on a white fill and once on black. Use the glass capsule frames with their fills, strokes and effects cleared, because the page draws the glass in CSS.
  2. Run `python3 tools/matte.py white.png black.png out.png`.
- **Positions:** if a capsule or the header changes size, update its position and size in `index.html`.
- **Who reacted:** each reaction chip in Figma is named `Reaction · <emoji> · <name>|<name>`. After exporting a timeline, read each chip's position (at 1×, relative to the export copy) and its name. Write them into `reactions.json` and into the inline data at the bottom of `index.html`. The page lays invisible hover/tap targets over the chips and shows the library Tooltip.
- **Cleanup:** delete the scratch copies from the Figma page afterwards.
