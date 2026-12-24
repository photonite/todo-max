# Proposal

## Why

The app's art comes from several sources: hand-built glyphs, thin stroke icons drawn inline in components, OpenMoji emoji, and stickers written as data URIs in `globals.css`. So it doesn't look like one product. A full redraw for Papelito now exists in `~/Downloads/papelito-art`, in two styles. **paper** is colored, sticker-like art for the body of the app. **line** is black outline art for the app's chrome. The redraw also includes 27 stickers that no frame offers yet.

## What Changes

- **Two art styles, one rule for where each goes.** The app's chrome uses line art: the header bar on the board and search pages, and the profile menu. Everywhere else uses paper art: notes, the todo screen, pickers, panels, toasts, the timeline and the sign-in page.
- **Glyphs:** the 32 glyphs keep their paper drawings, which are unchanged in the new set. Each glyph also gets a line version for use in the chrome.
- **Inline icons:** the 30 icons drawn inline in components are replaced by the new art. These are the checkbox, new-note plus, sort, pin, filters, bell, theme, hourglass, back arrows and sync star. Icons in the chrome use line art; the rest use paper art. Animations stay: the checkbox tick draws in, the hourglass turns and the mark morphs.
- **Emoji:** the Papelito emoji set (3,944 emoji, from `~/Downloads/papelito-emoji`) replaces OpenMoji for every emoji it draws. That covers every emoji the app offers and nearly all that people type. The few it lacks, such as lone skin-tone and letter symbols, keep their OpenMoji drawing. The privacy page credits the emoji as adapted from OpenMoji, under CC BY-SA 4.0.
- **Stickers:** every existing sticker and tape frame gets its paper drawing. Today these are data URIs and OpenMoji emoji. They become files the CSS points to. A sticker frame becomes only its sticker, with no line around the card; a frame that needs more brings a second sticker. Plain borders become one thin line just inside the card.
- **27 new sticker frames:** book, calendar, call, camera, car, cat, christmas, cleaning, coffee, gym, health, home, key, mail, movie, music, paw, piggy, pizza, place, plant, rain, rainbow sticker, rocket, snow, trophy and shopping cart. Each has a name in en, es and ar and a border in its own colors. They are grouped in the frame picker and stored in `todo_frames` (migration).
- **Paper patterns:** the seven drawn papers (waves, confetti, grain, starry, hearts, leaves, clouds) use the new drawings.
- **Logo:** the app's mark, the site icon and the home-screen icon stay as they are. The set's mark is not used. The demo avatars on the sign-in page are replaced with the new ones.
- Not in this change: line-style emoji (they stay in the art folder until a chrome place needs them), board surfaces, and email art.

## Capabilities

### New Capabilities
- `art-styles`: the app's two art styles, and which parts of the UI use which. It also covers drawing every icon, sticker and emoji the app ships from one set, and keeping state and motion when art is swapped.

### Modified Capabilities
- `ink-emoji`: the drawn set is the papelito set first, with OpenMoji as the fallback for emoji it doesn't cover.
- `todo-frames`: 27 new sticker frames, how the picker groups them, and sticker drawings in the papelito paper style.

## Impact

- Code: `src/app/_components/glyph/*` (line variants), `glyphs.tsx`, and the components with inline SVG: `checkbox`, `filters`, `sort-menu`, `theme-switch`, `notifications-bell`, `operation-status`, `pending-notes`, `new-todo`, `wordmark`, `todo-screen`, `skeleton`, `timeline`, `todo-row`, `footer`. Also `icon.tsx`, `src/lib/openmoji.ts`, `src/lib/emoji.ts`, `src/lib/todos/notes.ts`, `frame.tsx`, `globals.css`, `public/emoji`, `public/stickers`, `public/avatars` and the en/es/ar messages.
- Database: one migration that widens `todo_frames_frame_check` to the 27 new frame ids. It runs on production when this reaches `main`.
- Tests: frame lists, emoji mapping, the OpenMoji route fallback, and e2e frame-picker checks.
- Size: about 4,000 SVG files in `public/` (about 27 MB, most of it emoji). They are static, cached and sent only when shown.
