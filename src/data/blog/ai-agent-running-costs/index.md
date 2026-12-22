---
title: 'What does an AI agent cost to run? A worked example'
date: '2026-01-22'
updated: '2026-12-22'
description: "Why a ten-step agent costs far more than one question, how to estimate the bill before you build, and the cost that's usually bigger than the AI itself."
tags: ['ai agents', 'costs', 'ai strategy']
---

_Looking back at 2025._

In 2025 companies moved from trying agents to paying for them, and some of the bills were a surprise. One question to a model costs a fraction of a penny, so how expensive can an agent be?

It depends on how many steps it takes, for a reason that isn't obvious until you've seen it.

## The model reads everything again at every step

You pay for tokens, which are pieces of words. There's one price for what the model reads and a higher one for what it writes.

A model has no memory between calls. So at each step, an agent sends the whole story again: its instructions, the list of tools and everything that has happened so far. Step ten includes the results of steps one to nine.

Anthropic [reported in 2025](https://www.anthropic.com/engineering/multi-agent-research-system) that agents use about 4 times as many tokens as a chat, and that systems with several agents use about 15 times as many.

## A worked example

Say an agent starts with 5,000 tokens of instructions and tools. Each step adds 1,000 tokens, of which 300 are written by the model. It takes ten steps. To keep the sum simple, let's say the model costs 2 dollars per million tokens read and 10 dollars per million written. Prices change often, so put in the ones from your provider's page, such as [Anthropic's](https://platform.claude.com/docs/en/about-claude/pricing).

|                             | Tokens read                     | Tokens written | Cost per job |
| --------------------------- | ------------------------------- | -------------- | ------------ |
| One question and answer     | 5,000                           | 300            | $0.013       |
| Ten-step agent              | 95,000                          | 3,000          | $0.22        |
| The same agent with caching | 95,000, mostly at a lower price | 3,000          | $0.07        |

The agent did ten steps and cost seventeen times as much as one question. Reading made up most of that.

Caching means that the service remembers the part that hasn't changed since the last step, and charges much less to read it again. If storing a million tokens costs $2.50 and reading them again costs 10 cents, it cuts this example by about two thirds. It's often a small change to the code, so ask whether it's switched on.

At 1,000 jobs a month, that's between 70 and 220 dollars. Your own numbers will differ, so measure ten real jobs before you trust any estimate, including this one.

## The bigger cost is usually people

Say someone spends two minutes checking each result, and their time costs you £20 an hour. That's 67p a job, several times what the AI cost.

So when you compare options, compare the whole job. A model that costs twice as much and halves the checking time is the cheaper one. An agent whose work has to be redone one time in five isn't cheap at any price.

Add the parts that don't show up on the AI bill: connecting it to your systems, watching it, and fixing it when a supplier changes something.

## Five ways to spend less

1. Set a limit on steps and on spending for each job. An agent that gets stuck in a loop will keep paying to be stuck.
2. Use a smaller model for easy steps, such as sorting messages. Test it on past jobs first.
3. Return less from your tools. A tool that sends back a whole customer file when the agent needed a phone number makes every later step dearer.
4. Send work that can wait to a batch service. Anthropic, for one, charges half price for it.
5. Replace steps that never vary with ordinary code. Code reads nothing and costs next to nothing.

## Before you build

Work out three numbers: how many jobs a month, what each one costs you now, and how much checking the new way will need. If the saving disappears when you double the AI cost, choose another job.

We can do this sum with you before anything gets built, or look at the bills you already have, in our [cost and software review](/services/#cost-and-software-review). [Send us the job and the volume](/#contact).
