---
title: 'Why AI gets your company’s facts wrong, and how to fix it'
date: '2026-01-20'
updated: '2026-12-22'
description: 'A model has never read your price list. How retrieval (RAG) gives AI your own documents, why it still fails, and how to test whether an answer came from them.'
tags: ['rag', 'ai assistants', 'data quality', 'how-to']
---

_Looking back at 2023. Text and sources as of December 2026._

In 2023 many businesses gave a chatbot its first try, asked about their own company, and got a confident answer that was wrong. The model had a good idea of what a returns policy usually says. It had never seen theirs.

The usual cure is called retrieval, or RAG (retrieval-augmented generation). Before the model answers, your system searches your documents and puts the relevant pieces in front of it. The model then answers from what it has just been given.

It works. It also moves the problem somewhere you can see it, because a wrong answer now often starts with your documents or the search.

## Four ways it still goes wrong

The document is wrong. Three versions of the price list are in the shared folder, and the search found the one from last year. No model can tell which is right if you can't.

The search missed it. The customer asks about "sending something back" and your policy says "returns". Good systems search by meaning and by exact words, because product codes and names need exact matching.

The piece was cut badly. Documents are split into sections before they're searched. If a table is separated from its heading, the model sees "£45" and doesn't know what costs £45.

There was too much. Sending every document "to be safe" can backfire. A [2023 study](https://arxiv.org/abs/2307.03172) found that models used information worst when it sat in the middle of a long text. Newer models cope better with length, but ten relevant paragraphs still beat a hundred pages.

## Tell it what to do when the answer isn't there

A model will try to be helpful unless you give it another option. Something like this helps:

```text
Answer only from the documents below.
Name the document and section you used.
If the documents don't answer the question, say so
and offer to pass it to the team. Do not guess.
```

The instruction reduces guessing without ending it, so check it with a test.

## Test whether it's really using your documents

Try these four before anyone else uses it:

1. Ask twenty real questions whose answers you know, and check the source it names each time as well as the answer.
2. Change a fact in a test copy, such as making delivery take 11 days. If the answer doesn't change, it isn't reading your document.
3. Ask something your documents don't cover. The right reply is that it doesn't know.
4. Ask the same question as three different customers would put it.

When an answer is wrong, look at what the search returned before you change anything. If the right passage isn't there, a better model won't help. If it is there and the answer is still wrong, work on the instructions or the model.

## Some facts shouldn't come from documents

Stock levels, order status and account balances change all day. Don't put them in a document at all. Give the assistant a tool that looks up the live figure, and make the tool say when the figure was updated. Our post on [MCP server mistakes](/blog/mcp-server-mistakes/) covers that side.

Permissions matter too. If the assistant can search the HR folder, then so can everyone who uses it. Filter the search by who is asking, before the model sees anything.

## The dull work pays off

Pick the ten documents your staff look up most. Delete the old versions, give each one an owner and a review date, and write the exceptions down. Your people will benefit in the first week, whether or not you ever connect an AI to them.

If you'd like help choosing where to begin, that's what our [AI strategy](/services/#ai-strategy) service is for. [Tell us which question your team answers most often](/#contact).
