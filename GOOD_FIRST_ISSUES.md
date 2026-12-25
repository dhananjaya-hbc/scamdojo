# Good first issues

Ten specific tasks for new contributors. Each one is small, has a clear
"done" check, and touches one area. Each is also an open GitHub issue: see
[good first issues](https://github.com/dhananjaya-hbc/scamdojo/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).
Comment on an issue before you start so two people don't work on the same one.

Before you start, read [CONTRIBUTING.md](CONTRIBUTING.md).

---

### 1. Review the Sinhala in "A parcel is waiting" ([#1](https://github.com/dhananjaya-hbc/scamdojo/issues/1))

**Area:** translation · **Skills:** Sinhala

Read the `scams/lk/lk-parcel-fee-sms.json` section of
[SINHALA_REVIEW.md](SINHALA_REVIEW.md). Fix anything unnatural or unclear in
the `"si"` fields of the JSON file, then run `npm run sinhala-review`.

**Done when:** a native speaker has read every Sinhala string in the file and
the pull request lists what changed.

### 2. Review the Sinhala interface text ([#2](https://github.com/dhananjaya-hbc/scamdojo/issues/2))

**Area:** translation · **Skills:** Sinhala

Check every string in `src/i18n/strings/si.ts` (also listed at the top of
SINHALA_REVIEW.md). Pay special attention to button labels: they must be short
enough for a narrow phone screen.

**Done when:** every UI string has been reviewed and the app still builds.

### 3. Add a Sri Lankan "you won a lottery" scam ([#3](https://github.com/dhananjaya-hbc/scamdojo/issues/3))

**Area:** content · **Skills:** writing

Write a new `scams/lk/lk-lottery-prize.json` from the template, where a
message says the player has won a prize but must pay a "processing fee".
Find at least one public Sri Lankan news or police source first.

**Done when:** `npm run validate` passes and every source link opens.

### 4. Add a genuine "OTP you requested" message ([#4](https://github.com/dhananjaya-hbc/scamdojo/issues/4))

**Area:** content · **Skills:** writing

Add a genuine (`"isScam": false`) SMS where the player is logging in to their
own banking app and receives an OTP. The safe choice is to type it into the
app they opened themselves. Contrast it with `lk-bank-otp-call.json`.

**Done when:** it has `safe` and `overcautious` endings, `safeSigns` and
`whySafe`, and validation passes.

### 5. Show which language a text is missing in the validator output ([#5](https://github.com/dhananjaya-hbc/scamdojo/issues/5))

**Area:** tooling · **Skills:** TypeScript

`npm run validate` already reports `missing-translation`. Add a summary line
at the end, e.g. `Missing Sinhala: 3 strings`, in `scripts/validate.ts`, with
a test in `scripts/validate.test.ts`.

**Done when:** the summary appears only when translations are missing.

### 6. Add a "skip typing" option ([#6](https://github.com/dhananjaya-hbc/scamdojo/issues/6))

**Area:** UI · **Skills:** React

Some players want messages instantly even without reduced motion turned on.
Add a small toggle on the chat header that sets the typing delay to zero, and
remember it in `localStorage` (on the device only).

**Done when:** it works with the keyboard, has an accessible name, and
`src/ui/Game.test.tsx` covers it.

### 7. Group scenarios by country on the home page ([#7](https://github.com/dhananjaya-hbc/scamdojo/issues/7))

**Area:** UI · **Skills:** React

When scenarios from a second country arrive, the home page should show a
heading per country. Use the `country` field; keep a single list while only
one country exists.

**Done when:** tested with two fixture scams from different countries.

### 8. Prepare Tamil support ([#8](https://github.com/dhananjaya-hbc/scamdojo/issues/8))

**Area:** i18n · **Skills:** TypeScript, Tamil

Follow the steps at the top of `src/i18n/locales.ts`: add `ta` and create
`src/i18n/strings/ta.ts`. Don't add `ta` to any country in `COUNTRY_LOCALES`
yet, so existing scams fall back to English until translated.

**Done when:** the language switch shows தமிழ் and the build passes.

### 9. Check colour contrast in the ending badges ([#9](https://github.com/dhananjaya-hbc/scamdojo/issues/9))

**Area:** accessibility · **Skills:** CSS

Measure the contrast of every badge and verdict colour in
`src/ui/styles.css` (`.ending__badge`, `.verdict`, `.card__result`,
`.score__result`) against its background. Fix any pair below WCAG AA (4.5:1).

**Done when:** the pull request lists each pair and its ratio.

### 10. Add more brand names to the content guard ([#10](https://github.com/dhananjaya-hbc/scamdojo/issues/10))

**Area:** tooling · **Skills:** none

`src/engine/contentGuard.ts` blocks some real company names from scam text.
Add common Sri Lankan couriers, banks, telecoms and shopping sites that are
missing, and a test in `src/engine/contentGuard.test.ts` for one of them.
Avoid short words that appear inside normal words.

**Done when:** `npm test` passes and existing scenarios still validate.
