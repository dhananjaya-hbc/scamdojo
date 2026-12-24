---
title: "ScamDojo: practise on fake scams so you can spot the real ones"
published: false
tags: opensource, react, typescript, security
cover_image: https://dhananjaya-hbc.github.io/scamdojo/social-preview.png
---

<!--
DRAFT. Before publishing, re-read every
claim, and check that the scenario count still matches the site.
-->

Scam messages in Sri Lanka keep following the same few scripts: a courier
wants a small fee, a "part-time job" pays a little then asks for a deposit, a
caller from "your bank" needs the code that just arrived on your phone.
Warnings exist, but reading a warning is not the same as recognising the
moment when it is happening to you.

So I built **ScamDojo**, a small open-source game where you **play** the
conversation.

👉 Play: https://dhananjaya-hbc.github.io/scamdojo/
👉 Code: https://github.com/dhananjaya-hbc/scamdojo

## How it works

You open a scenario and a phone-style chat starts: an SMS, a chat message or a
phone call. Messages arrive with a short typing delay. You pick one of two or
three preset replies, and the conversation branches.

Every scenario ends in one of a few ways: you stayed **safe**, you had a
**close call**, you got **scammed**, or — for genuine messages — you were
**too cautious**. Then a **replay** walks back through the conversation and
marks each red flag on the message where it appeared, with a short
explanation.

Two of the five scenarios are **genuine** messages: a real delivery update and
a real card-payment alert. If you treat everything as a scam you will get
those wrong, which is the point. The goal is to notice specific warning signs,
not to distrust everything.

The first release has:

- 3 Sri Lankan scam scenarios (parcel fee SMS, online task job, bank OTP call)
- 2 genuine messages for contrast
- English and Sinhala, switchable mid-conversation without losing your place

## Rules the content follows

- **Invented names only.** Every company, link and phone number inside a
  scenario is made up. Links use the reserved `.example` domain.
- **Written from the target's side.** The game teaches spotting and escaping;
  it never explains how to run a scam.
- **No personal data.** Replies are buttons. There is nowhere to type
  anything, no account, no analytics.
- **Every scam has a public source.** Each scenario links to news reports or
  warnings showing the scam really happens.

## Add a scam with one JSON file

Each scenario is one file in `scams/<country>/<id>.json`: steps, replies,
red flags, endings, sources, and English and Sinhala text side by side.

```json
{
  "id": "first",
  "messages": [{ "text": { "en": "Pay Rs. 99 within 24 hours…", "si": "…" }, "clues": ["deadline"] }],
  "replies": [
    { "text": { "en": "Delete it", "si": "…" }, "ending": "safe" },
    { "text": { "en": "Open the link", "si": "…" }, "next": "page" }
  ]
}
```

`npm run validate` catches the mistakes that are easy to make by hand:

- a missing translation
- a reply pointing to a step that doesn't exist
- a step nobody can reach
- a loop with no way out to an ending
- a scam without a source
- real-looking brand names, links or phone numbers in the text

A test also plays **every path** through every scenario to make sure each one
reaches an ending.

## Stack

Vite, React and TypeScript, with Vitest. The game logic (state, replay,
paths, scoring, validation) is plain TypeScript with no React, so it is easy
to test and to reuse. The site is fully static.

## How you can help

- **Add a scam from your country.** CONTRIBUTING.md has an "add a scam in 15
  minutes" guide and a template.
- **Review the Sinhala.** All Sinhala text is listed in `SINHALA_REVIEW.md`
  and still needs a native-speaker review.
- **Add Tamil.** The i18n setup is ready for another language.
- **Pick a good first issue** from `GOOD_FIRST_ISSUES.md`.

Code is MIT, scenarios are CC BY 4.0, so teachers and workshops can reuse them.

If you've seen a scam message that should be in here, open an issue — just
leave out anyone's personal details.
