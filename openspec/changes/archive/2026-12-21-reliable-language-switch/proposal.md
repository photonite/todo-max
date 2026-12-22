# Proposal

## Why

Switching languages in the account menu saved `user_settings.locale` via `/api/form-saves/account/locale`, but never set the `locale` cookie or refreshed the page, and `useTrackedAction` dropped rapid clicks while a switch was pending.

## What Changes

- Set `LOCALE_COOKIE` on `/api/form-saves/account/locale` responses.
- Update `LanguageSwitch` to set `document.cookie` and `document.documentElement.lang` (never `dir`, keeping Arabic layout unchanged), call `router.refresh()`, and persist `user_settings.locale` in order via `useBackgroundSave`.
- Guard `LocaleSync` from reverting the cookie while an `account:locale` save is pending or unknown.
- Switch `LanguageLinks` on the login page to set `document.cookie` and `lang` + `router.refresh()` directly.

## Capabilities

### Modified Capabilities
- `localization`: language switching applies immediately via cookie + refresh while persisting to the profile in the background without flipping the page layout for Arabic.

## Impact

- `src/app/api/form-saves/account/locale/route.ts`, `src/app/_components/language-switch.tsx`, `src/app/_components/locale-sync.tsx`, `src/app/login/language-links.tsx`.
- `openspec/specs/localization/spec.md`.
