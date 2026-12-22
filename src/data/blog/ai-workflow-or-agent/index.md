---
title: 'AI workflow or AI agent? Start with the boring one'
date: '2026-05-14'
updated: '2026-12-22'
description: "Most business jobs need fixed steps with a little AI inside, and don't need an agent. How to tell the difference, with one job worked through both ways."
tags: ['ai agents', 'automation', 'ai strategy']
---

_Looking back at 2024. Text and sources as of December 2026._

By the end of 2024 everything was being sold as an agent. In December that year Anthropic published [a guide to building them](https://www.anthropic.com/engineering/building-effective-agents) that opened with calmer advice: use the simplest thing that works, and add complexity only when you need it.

The guide makes a useful distinction. In a workflow, your code decides the steps and calls a model where one is needed. In an agent, the model decides what to do next, and keeps going until it thinks the job is finished.

## One job, both ways

Take supplier invoices that arrive by email.

As a workflow:

1. An email arrives in the invoices inbox.
2. A model reads the attachment and picks out the supplier, number, total and due date.
3. Code checks the sum and looks for a matching order.
4. If everything matches, the invoice goes on the approval list. If it doesn't, a person gets it with a note about what's wrong.

There's one use of AI in there, in step two. You know what each invoice will cost to process, and when something breaks you can see which step did it.

As an agent, you'd write "process the invoices in this inbox" and give it access to email, the accounts and the orders. It might do very well. It might also email a supplier to ask about a missing number, which could be helpful, or could be the last thing you wanted.

For this job we'd choose the workflow every time.

## When an agent earns its place

Now change the job: "Find out why this customer's bill is higher than last year". The answer might be in the contract, a price change, extra usage or a mistake. Where you look second depends on what you found first. You can't draw the steps in advance, and that is what agents are good at.

| Question                      | Points to a workflow | Points to an agent           |
| ----------------------------- | -------------------- | ---------------------------- |
| Can you write down the steps? | Yes                  | They depend on what turns up |
| How often does it run?        | Hundreds of times    | Now and then                 |
| What does a mistake cost?     | A lot                | Little, or it's easy to undo |
| How quickly must it answer?   | Seconds              | Minutes are fine             |
| Can you check the result?     | Not easily           | Yes, quickly                 |

The last row surprises people. An agent is safest where its answer is easy to check, because you're trusting it with the route.

## You can grow from one to the other

Start by doing the job by hand with a chat assistant, five or ten times. Write down what you asked for and in what order. If the order hardly changes, you have the design for a workflow.

Then automate the steps, with a person approving the result. Look at which cases end up with that person. If they're all odd in different ways, that pile may be a job for an agent, with the workflow still handling the rest.

That order also gives you past examples to test with. Without them, you can't tell whether the agent is better than what it replaced.

## A question to ask suppliers

"Which parts of this does the model decide, and which parts are fixed?" A good supplier can draw it for you. If the answer is that the AI handles everything, ask what happens on the day it handles something badly.

We help businesses find the first job worth automating and choose the plainest design that does it. That's our [AI factories](/services/#ai-factories) service. [Tell us which job repeats most in your week](/#contact).
