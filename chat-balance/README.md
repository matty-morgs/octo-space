# Chat · stress tests

Live: https://matty-morgs.github.io/octo-space/chat-balance/ (v2) · v1: https://matty-morgs.github.io/octo-space/chat-balance/v1.html

## v2 · agent-heavy room (index.html)

The main page is now the Release train room: 26 messages, 24 from agents, with As today / Proposed / Proposed + bubbles. Source: [AG2] Product page "↳ Chat / Agent-heavy room · stress test v2" (`2463:2`). The room script lives in `v2/room.json` and in a hidden text node on that page (`2464:37`); the frames are built from it with the library message rows plus the proposed components in "Components · proposed (agent-heavy chat)".

Renders in `v2/img/`: `*_base.png` (chrome, with the timeline kept in layout at 0% opacity so the composer stays put), `*_ovl_today|proposed.png` (header + jump pill / Activity bar, matted with `tools/matte.py`), and `*_tl_<mode>.png` (timelines, 2×). Jump targets and timeline heights are at the top of the script in `index.html`.

Expanding: each timeline also has an `_open` render (every long message and agent run open, built as the "expanded (prototype)" frames). `v2/layout.json` (also inlined in `index.html`) holds each group's top and its Show more / agent run controls; the page slices the collapsed render at those groups and swaps in the open slice on click.

Sidebar collapsed: `desk_base_rail.png`, `*_wide.png` timelines (1318 wide) and `desk_ovl_*_wide.png` (from "Desktop · Release train · proposed · sidebar collapsed (rail)"). The layout data is the same at both widths.

Liquid glass: `desk_base*_liquid.png` (the v2 bases with the composer area cleared), `desk_composer_liquid(_wide).png` (composer contents, matted), `mob_base_liquid.png` and `mob_ovl_liquid_today|proposed.png` (status bar, capsule contents and Activity bar, from "Phone · Release train · proposed · liquid glass"). The glass itself is CSS, same recipe as v1.

Standard vs liquid (Dec 8): Standard is flat (`desk_base_std*.png`, `desk_ovl_std_*.png`, from the "standard (flat)" frames): chat edge to edge, a divider between sidebar and chat, solid header with a hairline; the phone header is solid with a hairline (CSS). Liquid floats everything: `desk_base_liq_glass*.png` (chat card on the canvas, no composer, no sidebar), `desk_side_on|off.png` / `desk_rail.png` (sidebar and rail contents over a CSS glass panel), `desk_ovl_liq_*.png` and `mob_ovl_liquid_*.png` (pill contents without fill, so the pill glass and its tint come from CSS).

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
