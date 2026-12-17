# Tasks

## 1. Building blocks

- [x] 1.1 A pulse animation for placeholder bars that stops under reduced motion, and a placeholder note component with fixed color, paper and line widths; verify in light and dark screenshots
- [x] 1.2 Share the board header's frame between the loaded page and its fallback; verify the header does not move when data arrives

## 2. Where it shows

- [x] 2.1 Board fallback: the header plus six placeholder notes in the board's grid; verify at desktop and 375px, in both modes, with the connection throttled, and that no sideways scroll appears
- [x] 2.2 Todo fallback: a full-screen note placeholder with a working back control; verify opening a todo with a throttled connection
- [x] 2.3 Invitation page fallback: one centered placeholder note; verify on a throttled load of an invite link
- [x] 2.4 Verify reduced motion stops the pulse, and that screen readers get one busy message rather than placeholder text

## 3. Finish

- [x] 3.1 Run lint, type check, unit tests and all browser suites once; update any assertion that looked for the "Loading..." text
