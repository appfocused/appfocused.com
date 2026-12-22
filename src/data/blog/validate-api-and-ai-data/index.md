---
title: 'Never trust data at the edge of your app, including what AI sends back'
date: '2025-12-09'
updated: '2026-12-22'
description: "TypeScript can't check data that arrives while your app is running. How to validate API and AI responses with Zod, and what a schema still won't catch."
tags: ['typescript', 'validation', 'ai agents', 'how-to']
---

_Looking back at 2022. Text and sources as of December 2026._

By 2022 TypeScript had become a normal choice for web projects, and it gave many teams a false sense of safety. TypeScript checks the code you write. It has no idea what another company's server will send you next Tuesday.

This line is a promise that nobody checks:

```ts
const invoice = (await response.json()) as Invoice;
```

If the reply has a different shape, nothing fails here. It fails later, somewhere unrelated, with an error about `undefined`. Or it doesn't fail, and the wrong number is saved.

## Check once, where the data comes in

The edge of your app is any place where data arrives from outside: an API, a form, a spreadsheet import, a message queue. Describe what you expect there and test the data against it. Our examples use [Zod](https://zod.dev), version 4, and we ran them in December 2026:

```ts
import { z } from 'zod';

const Invoice = z.object({
  number: z.string().min(1),
  customerId: z.string(),
  total: z.number().positive(),
  due: z.iso.date()
});

type Invoice = z.infer<typeof Invoice>;

const result = Invoice.safeParse(await response.json());
if (!result.success) {
  throw new Error(z.prettifyError(result.error));
}
```

You write the description once and get both the check and the TypeScript type. After that point the rest of your code can rely on the data.

## The same habit protects you from AI output

A language model is another outside source, and a creative one. Suppose you ask it to read an invoice and return JSON. We ran a typical reply through the check above:

```json
{
  "number": "INV-204",
  "customerId": "C-17",
  "total": "1,240.00",
  "due": "31/01/2027"
}
```

It looks fine to a person. The check says:

```text
✖ Invalid input: expected number, received string
  → at total
✖ Invalid ISO date
  → at due
```

Those messages are useful in themselves. Send them back to the model, and it has what it needs to correct the reply. Allow one or two attempts and then pass the job to a person, so that a bad scan can't keep the model busy all night.

Many AI services now offer structured output, where you supply the schema with the request. Use it, and keep your own check. [Anthropic's documentation](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) says that a refusal or a reply cut off at its length limit may not match the schema. As of December 2026, it also says that its newest models don't guarantee a match.

## A valid answer can still be wrong

This reply passes every check:

```json
{
  "number": "INV-204",
  "customerId": "C-17",
  "total": 12400,
  "due": "2027-01-31"
}
```

The invoice was for 1,240.00. The model lost a decimal point, and 12,400 is a perfectly good positive number.

A schema checks the shape. For the meaning, you need rules that know your business:

- Do the invoice lines add up to the total?
- Does this customer exist, and is this their usual currency?
- Is the amount far outside what this supplier normally charges?
- Has this invoice number been seen before?

These rules are ordinary code. They cost almost nothing to run, and they catch the mistakes that matter. Anything that breaks one goes to a person with the original document beside it.

## Where to start

Search your code for `as` next to `.json()`. Every match is a place where your app trusts a stranger. Start with the ones that touch money.

If AI already reads documents for you, or you'd like it to, we can help you work out which checks belong around it. That's part of our [AI factories](/services/#ai-factories) work. [Tell us what kind of documents you handle](/#contact).
