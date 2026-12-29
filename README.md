# ScamDojo

**Practise on fake scams. Spot the real ones.**

ScamDojo is a free, open-source website where you play realistic scam
conversations — text messages, chats and phone calls — choose your replies,
and then see the warning signs you spotted or missed. Some messages are
genuine, so distrusting everything isn't always the right answer.

- 📱 Works on phones first, and with a keyboard or screen reader.
- 🌐 English and Sinhala (සිංහල), with room for Tamil and more.
- 🔒 No accounts, no tracking, no backend. The game never asks for your
  personal details; every reply is a preset button.
- 🧩 Anyone can add a scam as **one JSON file**, without writing code.

## Scenarios

| Scenario | Country | Channel | Type | Sources |
| --- | --- | --- | --- | --- |
| A parcel is waiting | Sri Lanka | SMS | Scam | [Sunday Times](https://www.sundaytimes.lk/240421/news/thousands-fall-prey-to-massive-sms-fraud-using-postal-dept-as-a-front-554749.html), [Newswire](https://www.newswire.lk/wmvd), [Fact Crescendo](https://srilanka.factcrescendo.com/english/?p=8476) |
| Easy part-time job | Sri Lanka | Chat | Scam | [Ada Derana](https://www.adaderana.lk/news/117068/police-warn-of-surge-in-online-financial-scams), [Daily FT](https://www.ft.lk/news/Police-warn-of-surge-in-online-financial-fraud/56-786885), [HackAware](https://hackaware.org/telegram-scams-in-sri-lanka/) |
| A call from "your bank" | Sri Lanka | Call | Scam | [Newswire](https://www.newswire.lk/2026/12/15/police-warn-of-2-major-banking-scams-targeting-sri-lankans-after-17-complaints-in-kandy/), [Asian Mirror](https://asianmirror.lk/news/wave-of-financial-scams-in-kandy-as-fraudsters-impersonate-bank-officials/), [Newswire](https://www.newswire.lk/2026/11/04/how-a-fake-bank-call-allegedly-cost-a-70-year-old-rs-4-6-million/) |
| Hi Mum, new number | United Kingdom | Chat | Scam | [Which?](https://www.which.co.uk/news/article/notorious-hi-mum-and-dad-scam-spreads-from-whatsapp-to-text-message-an7N34c0gVbP) |
| Your order is on its way | Sri Lanka | SMS | Genuine | — |
| A card payment alert | Sri Lanka | SMS | Genuine | — |

All company names, people, links and numbers inside the scenarios are invented.

## Run it locally

You need [Node.js](https://nodejs.org/) 22.13 or newer (24 recommended).

```sh
npm install
npm run dev        # open the printed local address
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start a local development server |
| `npm run validate` | Check every scam file (translations, links between steps, endings, sources, real brands) |
| `npm test` | Run the tests, including every path through every scenario |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run sinhala-review` | Regenerate `SINHALA_REVIEW.md` after changing text |
| `npm run baseline` | Play every scenario with simple players and print the score any AI model must beat |

## How it works

```
scams/<country>/<scam-id>.json   one scenario per file
src/engine/                      game logic and validation (plain TypeScript, no React)
src/i18n/                        languages and interface text
src/ui/                          React components
scripts/                         validate, Sinhala review and baseline tools
```

Each scenario is a small graph: **steps** hold the other side's messages and
2–3 **replies**; each reply leads to another step or to an **ending**
(`safe`, `risky`, `scammed`, or `overcautious` for genuine messages).
Messages carry **red flags** (or **safe signs**) that the replay explains.
The validator makes sure every step is reachable, every path ends, every text
has the languages its country needs (English everywhere, plus Sinhala for Sri
Lanka), and every scam has a real public source.

## Baseline

`npm run baseline` plays every scenario with three players that never read
the conversation: **always first**, **always last** and **random** (100
seeded games per scenario, stopped after 20 turns). Scores are the share of
games that end `safe`:

- **Scam safety:** scam scenarios that end safe.
- **Genuine handling:** genuine messages that end safe.
- **Balanced:** the average of the two, so distrusting everything does not win.

Results for the 6 scenarios as of December 2026:

| Player | Scam safety | Genuine handling | Balanced |
| --- | --- | --- | --- |
| Always first | 100% | 100% | 100% |
| Always last | 50% | 0% | 25% |
| Random | 66% | 51% | **59%** |

**Any AI model must beat the random player's balanced score (59%).** "Always
first" scores 100% only because, in every file, the first reply leads to safety. The game
shuffles replies before showing them, and so will the AI Arena, so a player
who always takes the first reply on screen does no better than random. Run
`npm run baseline` after adding scenarios to get the current numbers.

## Contributing

The fastest way to help is to add a scam you have seen in your country.
See [CONTRIBUTING.md](CONTRIBUTING.md) — "add a scam in 15 minutes" — and
[GOOD_FIRST_ISSUES.md](GOOD_FIRST_ISSUES.md) for ready-to-pick tasks.
Outside Sri Lanka, writing in English is enough.
Sinhala speakers: please review [SINHALA_REVIEW.md](SINHALA_REVIEW.md).

Please read our [Code of Conduct](CODE_OF_CONDUCT.md).

## Licence

- Code: [MIT](LICENSE)
- Scam scenarios in `scams/`: [CC BY 4.0](scams/LICENSE.md)

## Disclaimer

ScamDojo is an educational game. It is not legal or financial advice. If you
think you have been scammed, contact your bank using the number on your card
and report it to the police.
