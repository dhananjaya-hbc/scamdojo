# ScamDojo — project rules

ScamDojo is an open-source static website where people play realistic scam
chats, choose replies, and learn the warning signs.
Tagline: "Practise on fake scams. Spot the real ones."

## Content rules (non-negotiable)

- **Invented names only.** No real brands, companies, banks, couriers, people,
  links, domains or phone numbers inside scam text. Use invented names
  (e.g. "SwiftLanka Couriers") and obviously fake links/numbers
  (e.g. `swiftlanka-parcel.example`, `07X XXX XXXX`). Real organisations may
  appear only as *sources* and in "what to do" advice (police, CERT, central
  bank hotlines) — and only when verified.
- **Target's side only.** Write from the point of view of the person being
  targeted. Teach spotting and escaping scams; never explain how to run one,
  how to make one more convincing, or how to avoid detection.
- **No personal data.** Never ask players for personal data. Every player reply
  is a preset button. No free-text inputs anywhere in the game.
- **Real sources.** Every scam (`isScam: true`) must list at least one public
  source URL showing the scam really happens. Never invent a source. If no
  source can be found, stop and tell the maintainer. Genuine (non-scam)
  messages explain why they are safe and do not need a scam source.

## Product rules

- Mobile first, keyboard accessible, respects `prefers-reduced-motion`.
- No backend, login, analytics or tracking. Static build only.
- Scam files need English; Sri Lankan (`lk`) files also need Sinhala
  (`requiredLocales` in `src/i18n/locales.ts`). The site's interface is in
  English (default) and Sinhala. Structure i18n so Tamil can be added by
  adding a locale code and strings — no code rewrites.
- Keep game logic (`src/engine/`) free of React and DOM code. UI lives in
  `src/ui/`. Engine functions are pure and unit-tested.

## Layout

```
scams/<country>/<scam-id>.json   one scam per file (CC BY 4.0 content)
scams/_template.json             template for contributors
src/engine/                      types, loader, game state, validation (pure TS)
src/i18n/                        locales and UI strings
src/ui/                          React components
scripts/validate.ts              `npm run validate`
```

## Commands

- `npm run dev` — local dev server
- `npm run validate` — check every scam file
- `npm test` — Vitest
- `npm run build` — type-check and build to `dist/`

## Working rules

- After each change: run `npm run validate`, `npm test` and `npm run build`.
- Commits: `<type>(<scope>): <summary>` (feat, fix, docs, test, refactor,
  chore, build, ci). One complete change per commit; tests with their code;
  docs/config/deps separate. No AI attribution lines.
- Work on a branch. Never push, deploy or publish without asking.
