## 1. Fix language switching

- [x] 1.1 Set `LOCALE_COOKIE` in `/api/form-saves/account/locale/route.ts`
- [x] 1.2 Update `LanguageSwitch` to apply `document.cookie` + `lang` + `router.refresh()` and save in order via `useBackgroundSave`
- [x] 1.3 Guard `LocaleSync` against reverting while `account:locale` is pending/unknown, and update `LanguageLinks`
- [x] 1.4 Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `openspec validate --specs`
