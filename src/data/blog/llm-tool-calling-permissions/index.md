---
title: 'How LLM tool calling works, and where your permission checks belong'
date: '2025-10-07'
updated: '2026-12-22'
description: 'The model only asks for an action. Your code decides whether it happens. A plain guide to tool calling, with a permission check you can copy.'
tags: ['tool calling', 'ai agents', 'security', 'how-to']
---

_Looking back at 2023. Text and sources as of December 2026._

Until 2023 a language model could write you an email but couldn't send it. On 13 June that year OpenAI [added function calling](https://openai.com/index/function-calling-and-other-api-updates/) to its service. Others followed, and it's now usually called tool calling. Every AI agent is built on it.

It's easy to picture the model reaching into your systems and doing things. That isn't what happens, and the difference decides where your security goes.

## What really happens

1. Your code sends the model a question and a list of tools, each with a name, a description and the details it needs.
2. The model replies with a request, such as "call `refund_order` with order 1042 and amount 35".
3. Your code reads that request and decides what to do with it.
4. Your code sends the result back, and the model carries on.

The model produces text at every step. Step three is ordinary code that you write, and nothing happens without it. So that's the place for your rules.

## Where the checks go

Here's a tool that handles a refund. The model supplies `input`. Your own sign-in system supplies `user`.

```ts
async function refundOrder(input: unknown, user: User) {
  const { orderId, amount } = RefundInput.parse(input);

  const order = await db.orders.find({
    id: orderId,
    companyId: user.companyId
  });
  if (!order) return { error: 'No such order for this account.' };

  if (!user.can('refund')) {
    return {
      error: 'This user cannot issue refunds. Suggest contacting a manager.'
    };
  }
  if (amount > order.refundable) {
    return { error: `The most that can be refunded is ${order.refundable}.` };
  }
  if (amount > 50) {
    return requestApproval({ order, amount, requestedBy: user.id });
  }
  return issueRefund(order, amount);
}
```

Four things in there are easy to miss.

The company comes from the signed-in user. If you let the model supply a customer or company ID and trust it, then anyone who can influence the conversation can ask for someone else's data.

The limits are in code. "Never refund more than £50" in a prompt will hold most of the time, and most of the time isn't good enough for money.

The errors are written for the model. It can explain "the most that can be refunded is 20" to the customer. It can do nothing with "Error 422".

The larger refund creates a request that a person has to approve. The tool reports that approval is pending, so the model has no reason to say that the money has been sent.

## Keep the list of tools short

Every tool you add is something the model can pick by mistake, and something an attacker can aim for. Leave out anything this user or this task doesn't need. A tool that isn't on the list can't be misused.

Prefer narrow tools as well. `refund_order` can be checked. `run_sql` can do anything, and you'd have to understand every query to know whether it's safe.

## Tool results are input too

When a tool returns an email, a web page or a customer's note, that text goes to the model, and it may contain instructions. OpenAI's announcement warned about this on the first day. We've written about it in [prompt injection for business owners](/blog/prompt-injection-explained/).

## A quick test

Take each tool your agent has and ask: if the model called this at the worst moment, with the worst values, what would stop it? If the answer is "the prompt tells it not to", you've found your next job.

We design and review these boundaries as part of our [agents and MCP apps](/services/#agents-and-mcp-apps) work. [Tell us what your agent is allowed to do](/#contact).
