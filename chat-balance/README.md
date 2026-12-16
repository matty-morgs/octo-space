# Chat · stress tests

Live: https://matty-morgs.github.io/octo-space/chat-balance/ (v2) · v1: https://matty-morgs.github.io/octo-space/chat-balance/v1.html

## v2 · agent-heavy room (index.html)

The main page is the Release train room: 26 messages, 24 from agents, with As today / Proposed / Proposed + bubbles. Source: [AG2] Product page "↳ Chat / Agent-heavy room · stress test v2" (`2463:2`). The room script lives in `v2/room.json` and in a hidden text node on that page (`2464:37`).

`index.html` is generated: edit `tools/page.template.html` (page shell, chrome layers, Tweaks panel), `v3/chat.js` + `v3/chat.css` (the live timeline) and `tools/notes.html`, then run `python3 tools/build_page.py`, which inlines `v2/room.json` and cache-busts the JS/CSS.

### The timeline is live HTML

Since the Christine / Carm round the chat timeline is real HTML rendered from `v2/room.json` by `v3/chat.js`, styled with the library's tokens (light and dark values at the top of `v3/chat.css`) and the component specs of the Proposed frames: room intro, joins line, day divider, New line, Catch up, message rows, Asks, quote cards, Show more, reactions, for-you tint, agent-run card, bubbles. Long posts are clamped by measuring the rendered lines (12 desktop / 8 phone in Proposed; 5 on the phone as today), and re-measured when the width or font changes. The jump pill / Activity bar is HTML too. Avatars are matted PNGs in `v3/av/`; icons are Phosphor (CDN); fonts are Google Fonts.

When the library changes a component the timeline uses, update `v3/chat.css` (and the Figma frames).

### Switches

Main bar: Tweaks (T), with the current version, style and theme above it, and Show (Both / Desktop / Phone). Version, Style and Theme live in Tweaks › View. Sidebar open / closed: button, or S / [. D flips the theme, I the room icons.

Team defaults (Dec 16): Proposed, Light, Liquid glass, Inter 14 Tight, grouped 3:1 spacing, capped line length, hover on every message, agent tag first with grey names, tinted quotes under the answer, runs open inside the card, room icons off, group messages on. The room opens at the New line (unread from 9:31, `unreadFrom` in room.json).

Tweaks (side panel on desktop, near-full-height bottom sheet on the phone that locks the page behind it), with a live preview at the top. All tweaks go in the URL when not default:

| Key | Values (default first) |
|---|---|
| `width` | `720` · `full` (line-length cap on message text) |
| `icons` | `off` · `on` (sidebar room marks) |
| `group` | `on` · `off` (same sender within 15 min) |
| `font` | `inter` · `lato` · `atkinson` · `plex` · `figtree` (timeline only) |
| `size` | `s` · `m` · `l` = 14 / 15 / 16 (phone +1) |
| `lead` | `tight` · `std` · `rel` = ±2px (14/22, 15/23, 16/24) |
| `pgap` | `std` · `slack` |
| `hover` | `all` · `people` · `off` (desktop) |
| `avsq` | `circle` · `square` (agent avatars) |
| `names` | `grey` · `ink` (agent names) |
| `people` | `off` · `card` |
| `quotes` | `tint` · `outline` |
| `qabove` | `show` · `hide` (quote when the parent is right above) |
| `acks` | `msg` · `chip` (m17, m20, m26) |
| `order` | `written` · `needs` (asks-you posts lead with what you need to do) |
| `replies` | `card` · `below` · `panel` (how a folded agent run opens) |

As today ignores the type and message tweaks: it shows the room as it ships.

- **Standard**: flat and docked. The chat is edge to edge on Surface/Container, the sidebar sits on Background/Container.
- **Liquid glass**: chat full-bleed, sidebar / rail floating as glass, header as glass pills, floating composer, glass pill and thread panel.
- **Sidebar**: closing slides the sidebar off to the left (0.24s) while the chat reflows.

### Sidebar

The sidebar is live HTML too (`navHTML()` in `v3/chat.js`, styles under "sidebar" in `v3/chat.css`), rebuilt from the Figma Navigation frame: 40px rows, 32px avatars, library tokens. Room names follow the font and text-size tweaks; rows hover. The collapsed rail is still a render.

Hover is driven by the real pointer (mouse or trackpad, iPad included) rather than CSS `:hover`, so it works where the browser reports touch as the main input and never sticks after a tap. On touch, press and hold a message for the same tint and action bar.

### Chrome renders (`v3/img/light|dark/`, all 2×)

| File | What | Placed at |
|---|---|---|
| `rail_std`, `rail_liq` | nav rail with / without the expand button | 0,0 · 64×1008 / 6,8 · 52×1008 |
| `hdr_std_l|r` | room header, left and right parts | panel 0,0 |
| `hdr_liq_l|r` | glass header pill contents; CSS draws the capsules | panel 0,0 |
| `comp_l`, `comp_r`, `hint` | composer contents and hint line; CSS draws the box | panel 24,872 (liquid 894) |
| `mob_base` | phone base (composer, home indicator), Standard | 0,0 |
| `mob_ovl_std`, `mob_ovl_liquid` | phone status bar + header, matted, no pill | 0,0 |

### Re-exporting chrome

Lay the clones out on one board, render it on white and on black (`get_screenshot` after `rescale(2)`), crop and matte: alpha = 1 − (W − B)/255, colour = B / alpha. For dark, set the Color collection to Dark on the board. Phone clones need the Platform collection on Mobile. Delete the board afterwards.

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
