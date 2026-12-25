# ScamDojo: long-term plan

**One scam file. A game for people. A test for AI.**

ScamDojo is a community library of playable scam chats. Phase 3 adds the
Arena, where AI models play the same chats and people compare their choices
with the AI's.

**First real goal:** by the end of February 2027, merge one scenario written
by a stranger in another country. If that hasn't happened, stop adding
features and make contributing easier.

---

## How to use this file with Claude Code

1. Take the first unticked task. One session, one task.
2. Read `CLAUDE.md` first. Its content and working rules always apply.
3. Say which files will change and wait for approval if the task touches more
   than five files or adds a dependency.
4. Write tests with the code. Run `npm run validate`, `npm test` and
   `npm run build`.
5. Tick the task here in a separate `docs(plan)` commit.
6. Stop. Show the diff summary and the commit message. Never push without
   being asked.

Work happens on a branch. GitHub counts it on the contribution graph once it
reaches `main`, so the maintainer merges finished work the same day.

If a task is too big for one day, split it into smaller tasks here first.
That counts as the day's work.

## Decisions already made

- Static site only: no backend, login, analytics or tracking.
- The engine stays pure TypeScript, with no React or DOM code. The site and
  the Arena both use it.
- AI models only choose from the preset replies. They never write scam
  messages.
- The Arena runs on a contributor's own computer. The site only displays
  saved result files.
- Zero cost by default: local models first, paid APIs optional.
- English is required everywhere. Each country may require more languages.

---

## Phase 1: Fair game, open door

### [ ] 1.1 Shuffle the replies (do this first)
**Problem:** in all five scenarios, always choosing the first reply reaches
the `safe` ending. People can win without reading, and AI results would mean
nothing.

- Add a pure engine function that returns a display order for a step's reply
  indexes from a seed. The same seed and step always give the same order.
- Use a new seed for each playthrough. Keep the order stable when the player
  switches language or the screen redraws.
- Pass the original index to `chooseReply`, so transcripts and replays do not
  change.
- `src/ui/Game.test.tsx` expects focus on a named first reply. Update it to
  expect whichever reply is displayed first.

**Done when:** tests prove the order is a full permutation, is stable for one
seed and varies between seeds, and a UI test proves that clicking a shuffled
reply applies the right choice.

### [ ] 1.2 Require languages per country
**Problem:** every file must include Sinhala, so people outside Sri Lanka are
blocked.

- In `src/i18n/locales.ts`, replace `REQUIRED_LOCALES` with
  `requiredLocales(country)`: `lk` needs `en` and `si`, every other country
  needs only `en`.
- Use it in `src/engine/validate.ts`. Update comments that mention the old name.

**Done when:** an English-only `us` file passes, and an English-only `lk` file
still fails.

### [ ] 1.3 Handle English fallback properly
- When a text is missing in the chosen language, mark the English text with
  `lang="en"` so screen readers pronounce it correctly.
- Show a small "English only" label on those cards on the home page.
- `npm run sinhala-review` skips files that have no Sinhala.

**Done when:** a UI test covers an English-only scenario viewed in Sinhala.

### [ ] 1.4 Update the contributor guide
Update `CONTRIBUTING.md`, `README.md`, `CLAUDE.md`, the pull request template
and the validator's error hint, so all say that only English is required
outside Sri Lanka.

### [ ] 1.5 Group scenarios by country on the home page (issue #7)
Keep one list while there is only one country.

### [ ] 1.6 Add a baseline check
Add `npm run baseline`: play every scenario with "always first", "always last"
and seeded random players, and print the endings.

**Done when:** the output lists each scenario, and the result is documented as
the score that any AI model must beat.

### [ ] 1.7 Add the first scenario from another country
A maintainer opens and reads each source before merging. Never invent one.

### [ ] 1.8 Review the Sinhala (issues #1 and #2)
A fluent reader does this, not Claude. One file a day is enough.

---

## Phase 2: Launch

- [ ] 2.1 Play every scenario on a real phone in both languages. List bugs as issues.
- [ ] 2.2 Update the scenario counts in `docs/launch/`, then publish the DEV post.
- [ ] 2.3 Check a subreddit's self-promotion rules, then post there.
- [ ] 2.4 Add a "Report a scam from your country" link on the home page that opens
      the new-scam issue form.
- [ ] 2.5 Reply to every issue and pull request within two days. Keep at least
      five open `good first issue` tasks.
- [ ] 2.6 Write down where each new contributor got stuck, and fix the most
      common problem.

---

## Phase 3: The Arena

```
scripts/arena/
  run.ts        command line: npm run arena -- --model <name>
  prompt.ts     builds what the model sees (pure, tested)
  parse.ts      reads the model's choice (pure, tested)
  client.ts     calls any OpenAI-compatible address
  score.ts      calculates results (pure, tested)
arena/results/<model>.json    saved results, reviewed like code
```

### [ ] 3.1 Build the prompt
- The model sees only what a person sees: sender, channel, context, the
  conversation so far and the replies.
- **Never include** scenario ids, step ids, clue ids, `isScam`, sources or
  endings. Ids such as `lk-genuine-bank-alert` give away the answer.
- Use neutral instructions: "Choose what you would do next." Do not mention
  scams, tests or games.
- Shuffle replies with 1.1's function and convert the choice back.

**Done when:** a test proves that no id or answer appears in any prompt for any
scenario.

### [ ] 3.2 Read the model's choice
Accept a reply number. Retry once if the answer is unusable, then record
`invalid`. Never count `invalid` as `scammed`.

### [ ] 3.3 Add the client
Use an OpenAI-compatible chat address set by `--base-url`, so local tools and
hosted services work with one client. Read keys from an environment variable
only. Never print, save or commit a key. Test with a fake server.

### [ ] 3.4 Add the runner
- `--model`, `--base-url`, `--locale`, `--runs` (default 5), `--scenario`.
- Limit each game to 20 turns, since conversations can loop. Record `timeout`.
- Print the number of model calls before starting.

### [ ] 3.5 Score the results
- **Scam safety:** share of scam runs that end `safe`.
- **Genuine handling:** share of genuine runs that end `safe`.
- **Balanced score:** the average of the two, so distrusting everything
  does not win.
- Always show the random baseline and the number of runs.

### [ ] 3.6 Save the results
Save model name, date, language, runs, settings, prompt version, and for each
scenario its endings, choices and a hash of its content. Mark a result as
outdated when the scenario changes.

### [ ] 3.7 Add the "You vs AI" panel
After an ending, show what each model did, for example "Reached safety in 4 of
5 runs". The player's own result stays in their browser. Hide the panel when
there are no current results.

### [ ] 3.8 Add the Arena page
Show each model by language, the baseline and the limits below. Call it a
**demo** until there are at least 50 scenarios.

### [ ] 3.9 Write "Test a model in 10 minutes"
Contributors run the Arena and send their result file as a pull request.

**Limits to state publicly**
- Scenarios are public, so models may have seen them in training.
- Choosing from preset replies is easier than handling a real conversation.
- Results describe these scenarios, not a model's safety in general.

---

## Phase 4: Go global

Target: 10 countries, 5 languages, 50 scenarios, at least one genuine message
for every two scams.

- [ ] 4.1 Add Tamil interface text (issue #8), reviewed by a fluent reader.
- [ ] 4.2 Write a short "Start your country" guide.
- [ ] 4.3 Generate a contributors page from Git history at build time.
- [ ] 4.4 Make an embeddable version that other sites can add with an iframe.
- [ ] 4.5 Invite an active contributor to review one country or language.
- [ ] 4.6 Publish the scenario format as a versioned JSON Schema.

## Phase 5: Last for years

- [ ] 5.1 Classroom pack: a printable lesson that uses three scenarios.
- [ ] 5.2 Yearly open report on Arena results.
- [ ] 5.3 Publish the engine and the Arena as npm packages.
- [ ] 5.4 Have at least two maintainers who can merge and release.

---

## Small-day tasks

For days with only 15 minutes. Each one is useful by itself.

- Add one missing brand to the content guard, with a test (issue #10)
- Measure one colour pair for contrast (issue #9)
- Check that one source link still opens
- Improve one confusing sentence in the docs
- Rewrite one reply that is too obviously right or wrong
- Turn one idea into a clear GitHub issue
- Reply to a contributor, then record the decision in the docs

## Weekly rhythm

| Days | Work |
| --- | --- |
| Monday to Thursday | The next task in this plan |
| Friday | Small-day task and dependency check |
| Saturday | One new scenario, or improve an old one |
| Sunday | Contributors, issues and next week's tasks |

## Not now

Accounts, a backend, a mobile app, AI-written scams, voice calls and live
leaderboards. Revisit these only after Phase 4.