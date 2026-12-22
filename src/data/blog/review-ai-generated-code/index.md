---
title: 'How to review AI-generated code before it reaches customers'
date: '2025-07-24'
updated: '2026-12-22'
description: 'Coding assistants arrived in 2021 and moved the work from writing to reviewing. What to check in AI-written code, and how to keep review from becoming a queue.'
tags: ['ai coding', 'code review', 'software delivery']
---

_Looking back at 2021. Text and sources as of December 2026._

On 29 June 2021 GitHub [announced a preview of Copilot](https://github.blog/news-insights/product-news/introducing-github-copilot-ai-pair-programmer/). It could suggest whole lines or entire functions as you typed. For routine code it was startling.

It also moved the hard part of the job. Producing a plausible function now takes seconds, and deciding whether it's right takes as long as it ever did. Five years later the assistants write whole features, and that gap has grown.

## Feeling faster and being faster

In early 2025 the research group METR [ran a careful experiment](https://arxiv.org/abs/2507.09089). Sixteen experienced developers did 246 real tasks in large projects they knew well, some with AI tools and some without. With AI, the tasks took 19% longer. The developers believed they had been 20% faster.

That's one small study, of experts in familiar code, with tools that have since improved. Your team may well see a gain. What stays useful is the gap between the feeling and the clock. If you're paying for these tools, measure how long work takes from start to release. A survey of how people feel won't tell you.

## Where AI code goes wrong

Mistakes made by people often look like mistakes. Generated code is tidy and well named, which is what makes the faults easy to skim past. These are the places we look first.

Does it solve the problem you have? The code may answer a slightly different question from the one in the ticket. Read the request again before you read the code.

Was something quietly removed? Check deleted lines before added ones. A check that looked redundant may have been there for a reason.

What happens when it fails? Look for errors that are caught and ignored, and for default values that hide a missing answer. A price of 0 is worse than an error message.

Do the tests test anything? An assistant that writes both the code and the test can make the same wrong assumption twice. Break the code on purpose and see whether a test fails.

Is that package real, and do we want it? Models sometimes suggest packages that don't exist, and an attacker can publish something harmful under a likely name. Look up every new dependency.

Did we already have this? You may find a third way of formatting dates. Each one works, and together they're a burden.

## Keep review from becoming a queue

If one person used to review three changes a day and now receives ten, something gives. Usually it's attention.

- Keep changes small. Ask for one purpose per change, even though the tool could do five at once.
- Let machines check what they can, such as formatting, types, tests and known security problems, before a person looks.
- Ask the author to say what they checked and how. "It works" is not enough, whether a person or an agent says it.
- Match the care to the risk. Payments and sign-in deserve two people. An internal report may need a glance.
- Make somebody the owner. If the only explanation for a line is that the AI wrote it, the change isn't ready.

## For owners who don't read code

Ask your team or supplier three questions. Who reviews what the AI writes? What stops a bad change from reaching customers? How would we undo one? Good teams answer these in a minute.

We help teams set up that routine as part of [AI factories](/services/#ai-factories), where agents do the repeatable work and people approve the results. [Tell us how changes reach your customers today](/#contact).
