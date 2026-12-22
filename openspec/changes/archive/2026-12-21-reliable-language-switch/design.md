# Design

- `request.ts` reads `LOCALE_COOKIE` first, so both the client (`document.cookie`) and `/api/form-saves/account/locale` (`NextResponse.cookies.set`) write `LOCALE_COOKIE`.
- Only `document.documentElement.lang` is updated (matching `layout.tsx`), preserving the fixed LTR shell with RTL text regions for Arabic.
- `LocaleSync` checks `owner.getSnapshot()` for pending/unknown `account:locale` operations before syncing `saved` back to the cookie.
