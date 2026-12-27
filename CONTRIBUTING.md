# Contributing to ScamDojo

Thank you for helping people spot scams. You don't need to know how to code:
a scenario is **one JSON file**.

- [Add a scam in 15 minutes](#add-a-scam-in-15-minutes)
- [The rules](#the-rules)
- [Other ways to help](#other-ways-to-help)
- [Working on the code](#working-on-the-code)

---

## Add a scam in 15 minutes

### 1. Find a public source (3 min)

Every scam needs at least one public page showing that it **really happens**:
a news article, a police or CERT warning, a bank or regulator notice.
Copy its link, headline, publisher and date.

> No source? Don't make one up. Open a
> ["New scam idea" issue](../../issues/new/choose) instead, and someone can
> help find one.

### 2. Copy the template (1 min)

Copy `scams/_template.json` into the folder for your country, named after the
scam:

```
scams/lk/lk-fake-lottery-win.json
      ^^ ^^^^^^^^^^^^^^^^^^^^
      |  the file name must equal "id" inside the file
      two-letter country code; must equal "country" inside the file
```

You can do this on GitHub without installing anything: open
`scams/_template.json`, copy its contents, then go to your country folder,
choose **Add file → Create new file**, and paste.

### 3. Write the conversation (8 min)

Fill in the fields. The template shows each one.

| Field | What to write |
| --- | --- |
| `id` | Lower-case words joined by dashes, starting with the country: `lk-fake-lottery-win` |
| `category` | One word, e.g. `delivery`, `jobs`, `banking`, `lottery`, `romance`, `shopping` |
| `channel` | `sms`, `chat` or `call` |
| `isScam` | `true` for a scam. `false` for a genuine message (then use `whySafe` and `safeSigns` instead of `ifItHappened` and `redFlags`) |
| `sources` | The page(s) from step 1 |
| `title`, `summary` | Shown on the home page. Keep the summary neutral: don't reveal whether it's a scam |
| `sender` | An **invented** name |
| `context` | Optional: what the player was doing before the message arrived |
| `start` | The `id` of the first step |
| `steps` | Each step has `messages` (from the other side) and 2 or 3 `replies` |
| `note` | Optional on a message: `true` for something the player sees that the sender doesn't say, such as a web page or an SMS arriving during a call |
| `replies` | Each reply has `next` (another step id) **or** `ending` (`safe`, `risky`, `scammed`) |
| `redFlags` | Warning signs, each with a `title` and `explanation`. Attach them to messages with `"clues": ["flagId"]` |
| `endings` | `safe`, `risky` and `scammed` for scams; `safe` and `overcautious` for genuine messages |
| `ifItHappened` | Practical steps for someone who fell for it |

Tips for a good scenario:

- Keep it short: 3–5 steps is plenty.
- Write the scammer's messages the way they really arrive, but keep the
  focus on what the **target** should notice and do.
- Give at least one path to each ending, and at least one early way out.
- Use `feedback` on replies to explain a choice in the replay.

### 4. Translate (2 min, or ask for help)

Every text needs English (`"en"`).

- **Outside Sri Lanka, English is enough.** Delete the template's `"si"`
  lines, or keep them if you can write Sinhala.
- **Sri Lankan scenarios** (`scams/lk/`) also need Sinhala (`"si"`). If you
  don't write Sinhala, put your best attempt or copy the English, and say so
  in your pull request. A Sinhala speaker will help.

### 5. Check and send (1 min)

If you have Node.js installed:

```sh
npm install
npm run validate
```

Fix anything it reports. Then open a pull request and fill in the checklist.
If you don't have Node.js, just open the pull request: the automatic checks
will run `npm run validate` for you and show any problems.

---

## The rules

These keep ScamDojo safe and trustworthy. Pull requests that break them
will not be merged.

1. **Invented names only.** No real companies, banks, couriers, apps, people,
   links or phone numbers inside the conversation. Use invented names
   (`Kurulu Express`), links ending in `.example` (`kurulu-express.example/pay`)
   and masked numbers (`07X XXX XXXX`). The validator catches many real names,
   links and numbers, but not all of them.
2. **The target's side only.** Teach people to spot and escape scams. Never
   explain how to run a scam, make one more convincing, or avoid being caught.
3. **No personal data.** Replies are preset buttons. Never ask players to type
   or share anything about themselves.
4. **Real sources.** Every scam links to a public page showing it really
   happens. Never invent a source. Real organisations may appear in `sources`
   and in general advice ("report it to the police"), nowhere else.
5. **Be kind to victims.** Anyone can be scammed. Endings should help, not blame.

---

## Other ways to help

- **Review translations:** read [SINHALA_REVIEW.md](SINHALA_REVIEW.md) and
  suggest better wording.
- **Add a language:** see the steps at the top of `src/i18n/locales.ts`.
- **Pick a task:** [GOOD_FIRST_ISSUES.md](GOOD_FIRST_ISSUES.md).
- **Report a bug or an accessibility problem:** open an issue.

---

## Working on the code

```sh
npm install
npm run dev        # local server
npm run validate   # check scam files
npm test           # unit, UI and every-path tests
npm run build      # type-check and build
```

- Game logic lives in `src/engine/` and must not import React or touch the DOM.
- UI lives in `src/ui/`. Keep it mobile first, keyboard accessible, and
  respect `prefers-reduced-motion`.
- Interface text lives in `src/i18n/strings/`. TypeScript makes sure every
  language has every key.
- After changing any Sinhala text, run `npm run sinhala-review`.
- Commit messages: `type(scope): summary`, e.g. `feat(content): add lottery scam`.

By contributing, you agree that code is licensed under [MIT](LICENSE) and
scenarios under [CC BY 4.0](scams/LICENSE.md), and you agree to follow the
[Code of Conduct](CODE_OF_CONDUCT.md).
