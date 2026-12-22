---
title: 'How to test an AI agent on last month’s work'
date: '2026-08-13'
updated: '2026-12-22'
description: 'You already have the best test for an AI agent: jobs you finished last month. How to build a small test set, mark it fairly and read the results.'
tags: ['ai agents', 'evaluation', 'testing', 'how-to']
---

_Looking back at 2025. Text and sources as of December 2026._

A demo shows that an agent can do a job once, with an example the supplier picked. What you need to know is how it will do on your work, on a normal Tuesday.

You have the material to find out. Last month your team did the same job many times, and you know how each one should have ended.

## Collect twenty jobs

Anthropic's [guide to testing agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) suggests that 20 to 50 tasks taken from real failures are a good start. For a small business, twenty is enough to learn a lot.

Choose them with some care:

- ten ordinary ones, picked at random so that you don't choose the tidy ones
- five that went wrong or needed a second look
- three where the right answer was to do nothing, or to ask somebody
- two that are plain odd

The three "do nothing" cases matter. If every example calls for action, you'll never find out that the agent always acts.

Remove personal details that aren't needed, and check that you're allowed to use the rest for this. Then store what came in separately from the right answer, so that the agent can't see it.

## Decide how you'll mark them

Write down what counts as correct before you run anything. It's surprisingly easy to be generous once you've seen a nice-looking answer.

Where you can, let code do the marking. Is the total right? Is it the right customer? Did it leave the paid invoice alone? For things that need judgement, such as the tone of a reply, have someone who knows the job mark it as acceptable or not. Scores out of ten sound precise, and two people will rarely agree on them.

## Run it safely, more than once

Use a copy of your systems, where emails go nowhere and payments aren't real.

Then run every job three times. The same agent can give different results with the same input, and you need to know how often. An agent that's right three times in four on any single run will get all three right only about 42% of the time (0.75 × 0.75 × 0.75).

## Read the results properly

Suppose it gets all twenty right. That's encouraging, and it proves less than you'd think. An agent that fails one job in ten would still pass a twenty-job test about 12% of the time. Keep the checks on after launch, and keep counting.

Suppose it gets sixteen right. Look at the four before you decide anything.

| What went wrong                         | What to do                                                      |
| --------------------------------------- | --------------------------------------------------------------- |
| It didn't have a fact it needed         | Give it the fact, or a tool to find it                          |
| The instructions could be read two ways | Rewrite them. A new member of staff might have misread them too |
| It knew enough and still got it wrong   | Try another model, or put a check after that step               |
| Your "right answer" was wrong           | Fix the test. This happens more often than you'd expect         |

Read what the agent did on the way, as well as what it produced. Sometimes it gets the right answer by luck.

## Compare it with today

Your team isn't perfect either. If people get this job right 95% of the time and take ten minutes, that's the figure to beat. An agent at 90% that hands over the ones it isn't sure about may be better than both.

## Keep the test

Those twenty jobs are worth more than the agent. Run them again whenever you change the instructions, switch model or connect something new. When a real job goes wrong, add it to the set. After a year you'll have a precise description of what "done well" means in your business, and any future supplier can be measured against it.

We build test sets like this before we build the agent, as part of our [AI factories](/services/#ai-factories) service. [Tell us which job you'd test first](/#contact).
