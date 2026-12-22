---
title: 'How to design AI approval screens that people actually read'
date: '2026-07-02'
updated: '2026-12-22'
description: "People approve nearly everything an AI agent asks for. How to show less, show the right details, and keep a person's yes worth something."
tags: ['ux', 'ai agents', 'approvals', 'how-to']
---

_Looking back at 2025. Text and sources as of December 2026._

"There's always a person in the loop" was the standard reassurance of 2025. It's a good principle, and it can fail in a quiet way. The person is there, the screen is there, and they press Approve without reading.

Anthropic [published a figure](https://www.anthropic.com/engineering/claude-code-auto-mode) for its own coding tool in March 2026: people accepted 93% of the requests for permission. Some of that is because most requests were fine. But when fourteen out of fifteen are fine, nobody studies the fifteenth.

Blaming the person doesn't help. The screen can be designed better.

## Ask less often

Sort the actions by what happens if they go wrong.

| Action                                | What to do                                           |
| ------------------------------------- | ---------------------------------------------------- |
| Reading, searching, drafting          | Don't ask. Keep a record                             |
| Changes you can undo                  | Don't ask. Show them afterwards, with an Undo button |
| Sending, paying, deleting, publishing | Ask, every time                                      |

Every question you remove from the first two rows makes people more careful with the third.

## Show what will happen

Compare these two.

```text
The agent wants to run: send_reminders
[Approve] [Cancel]
```

```text
Send 14 reminder emails, from accounts@example.com

Total owed: £18,420
Largest: Northfield Print, £3,860, 52 days late
Unusual: Harbour Café was sent a reminder yesterday

[See all 14]  [Send 14 emails]  [Don't send]
```

The second can be judged in ten seconds. It gives the number, the amount and who's affected. The button says what it does, so a person in a hurry still reads "Send 14 emails". And it points out the odd one, which is where their attention should go.

Have ordinary code find the unusual items, using rules you've chosen, such as a new bank account, an amount above the normal range or a customer contacted this week. If the model writes its own summary of why you should say yes, treat that text as a sales pitch.

## Let people approve part of it

With only yes and no on offer, a batch with one mistake in it gets approved, because starting again is annoying. Let people untick a line or correct an amount and send the rest.

When someone does change something, save the change. Those corrections are the best list you'll ever get of what the agent does badly.

## Make sure they approve what gets sent

The action has to use exactly what was on the screen. If the agent rebuilds the email after the approval, the person approved something else. Store the final version, show that, and send that.

Let approvals run out as well. A yes given on Friday may be wrong by Monday, when the customer has paid.

## Test the reviewer, gently

Now and then, put a known mistake into a test batch and see whether it's caught. Tell the team that you do this. If it slips through, change the screen before you talk to the person: fewer items, clearer differences, the unusual ones first.

Watch the time as well. If a batch of forty gets approved in three seconds, then nobody is approving it. Either that step is safe enough to go without a person, or the screen isn't doing its job.

## Where to start

Take the approval you have today and count last month's answers. If nobody ever said no, find out why. We design these screens and the rules behind them as part of our [AI factories](/services/#ai-factories) work. You can see the idea in our example of [an approval screen inside an AI chat](/blog/mcp-apps-interface-inside-ai-chat/), or [show us yours](/#contact).
