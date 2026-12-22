---
title: "How to check an AI agent's work before you trust it"
date: '2026-12-22T09:00:00.000Z'
description: 'An AI agent can report success when nothing arrived. Six checks to add before one sends your invoices or updates your records, with examples to copy.'
tags: ['ai agents', 'verification', 'how-to']
---

We rebuilt this website with an AI agent in December 2026. Before launch, we sent one test message through the contact form. The server answered `200 OK`, which is how web servers say that a request succeeded.

The message never reached our inbox.

The page we were about to launch would have told a visitor "Thank you. Your message is on its way to us." An agent sending that message would have reported success too, because success is what it was told. We only found out because a person opened the inbox and looked.

Losing a test message did no harm. But suppose an agent sends your invoice reminders. With the same gap, some customers never get chased, and the report says they all were.

## Why agents say "done" too early

An agent works by calling tools: send this email, update that record. Each tool sends back a reply, and that reply is usually all the agent can see. If the reply says "OK", the agent has no reason to doubt it.

"OK" can mean several things:

1. Something received the request and may act on it later.
2. A record changed, so the invoice is now marked as reminded.
3. The reminder is in the customer's inbox.

You care about the third. Most tools report the first or second. Email shows the difference well: Amazon's email service [can accept a message](https://docs.aws.amazon.com/ses/latest/dg/send-email-concepts-process.html) and only later find out that the recipient's mail server refused it. The refusal comes back separately, to whoever set up a place to receive it.

People who test agents for a living make the same distinction. Anthropic's [guide to testing agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) uses the example of booking a flight. The agent may say that the flight is booked, but what counts is whether the reservation is in the database.

## 1. Write "done" as something you can look at

"Send the overdue reminders" doesn't tell an agent how to know it has finished. This does:

> Send a reminder for each invoice on the approved list. An invoice is done when the email service reports its reminder as delivered. List any that are not delivered after one hour, with the reason.

If you can't finish the sentence "it is done when I can see…", the job isn't ready to hand over. The same is true when you hand a job to a person.

## 2. Check from the other end

Don't let the tool that did the work be the only one that confirms it. Look where the result should appear:

| The agent did this        | Check this                                        |
| ------------------------- | ------------------------------------------------- |
| Sent an email             | The delivery report, or a test inbox you own      |
| Updated a customer record | Read the record again, in a new request           |
| Published a page          | Open the public address and look for the new text |
| Raised an invoice         | Find it in the accounts, with the right total     |

Our form test failed the first of these. The sending side looked healthy from start to finish, so more tests of the sending side would have told us nothing.

## 3. Give "I don't know" its own status

Many workflows have two results, sent and failed. Real ones need at least one more:

```ts
type ReminderStatus =
  | 'accepted' // the email service took it
  | 'delivered' // the recipient's mail server took it
  | 'failed' // refused, with a reason
  | 'unknown'; // no answer, so check before trying again
```

`unknown` matters most when a request times out. The email may have gone, or it may not. An agent that treats a timeout as a failure will try again, and your customer gets two reminders, or pays twice.

The usual cure is an _idempotency key_. This is a label for the job, sent with every attempt, so the other system can recognise a repeat. [Stripe's payments service](https://docs.stripe.com/api/idempotent_requests) works this way: the same key won't create a second charge, as long as you retry while Stripe still remembers the key. Create the key once per job, before the first attempt, and store it. If the agent makes up a new key for each try, you have no protection at all.

Even `delivered` has limits. It means that the other mail server took the message, and the message may still be in a spam folder. Decide how far you need to follow each job, and name the status after what you really know.

## 4. Ask the agent for its evidence

A summary only gives you the agent's opinion of its own work, so ask what it looked at. We'd put something like this in the instructions:

```text
When you finish, report:
- what you checked, where you looked, and what you saw there
- the ID or link of each item you changed
- anything you could not check, and why

Do not write "done" for an item you have not checked.
```

The third line matters most, because it gives the agent an honest way to say that something is unconfirmed. [Claude Code's own guidance](https://code.claude.com/docs/en/best-practices) says the same about programming: ask for the command and its output, because "All tests pass" on its own tells you very little.

An agent can still get its evidence wrong. For anything that matters, have ordinary code do the check and let the agent read the result.

## 5. Do the sums on long jobs

Suppose each step of a job works 95% of the time, and one failure doesn't affect the next. A job with ten steps then finishes cleanly about 60% of the time (0.95 multiplied by itself ten times).

So don't rely on one good demo. Run the same job several times on past work where you know the right answer, and count how often the _whole_ job comes out right. Then add checks after the steps that can't be undone, because a mistake there costs the most.

## 6. Put people where mistakes can't be undone

If a person approves every step, they soon stop reading. Save their attention for actions you can't take back, such as sending, paying, deleting and publishing. Show them exactly what will happen: the recipient, the amount and the wording.

This website works that way. An agent can write a change and check it, but a person approves it before it goes live.

## Start with one job

Pick something an automation already does for you, such as form enquiries, order confirmations or reminders. Send one real example through it today. Then go to the far end and look for it.

If you'd like help choosing the job, or building the checks around it, that's what our [AI factories](/services/#ai-factories) service covers. [Tell us what you'd like to hand over](/#contact).
