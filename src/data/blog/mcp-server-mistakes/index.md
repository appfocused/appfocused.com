---
title: '7 MCP server mistakes to avoid when connecting AI to business data'
date: '2026-09-17'
updated: '2026-12-22'
description: 'What to get right before Claude or ChatGPT reads your business data through MCP: permissions, old figures, unclear names, cut-off lists and data leaks.'
tags: ['mcp', 'ai agents', 'security', 'how-to']
---

One of [our own projects](/projects/) is an app that brings several investment accounts together on one page. We also connected it to an AI assistant, so we can ask a question instead of opening the app.

The connection uses MCP, the Model Context Protocol. It's a standard way to give an assistant a set of _tools_, which are actions it can ask your software to carry out. You run a small program called an MCP server, and it offers the tools.

Connecting it doesn't take long. The trouble comes later, when the assistant confidently uses whatever you gave it, including things you forgot to explain. We'd check for these seven mistakes on any system, whether it holds investments, orders or customer records.

## 1. Asking the model to behave instead of limiting it

Our assistant can read the accounts and can't trade, because no tool on the server can trade or change anything.

If you only write "never change an order" in a prompt, the model can misread it or be talked out of it. Leave the tool out, and give the server a login that can't write to the database either.

MCP does let a server label a tool as read-only. The label doesn't stop anything by itself. [The specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) tells apps not to trust these labels unless they trust the server they came from.

## 2. Leaving the date off your figures

A price from last Tuesday and a price from this morning are both just numbers. A person might notice the date in the corner of the screen. The assistant only sees what the tool returns, so without a date it will describe last week's figure as today's.

Our server adds a freshness block to its replies about holdings and performance. In simplified form, with invented data:

```json
{
  "holdings": [{ "name": "Example Fund", "allocation": "12%" }],
  "freshness": {
    "prices": {
      "pricesAsOf": "2026-01-15",
      "stale": [{ "name": "Example Fund", "pricesAsOf": "2026-01-09" }]
    }
  }
}
```

The data alone isn't enough. The tool's description also tells the assistant to state the date whenever it gives a value, and to name anything out of date. The same applies to stock levels, exchange rates and account balances.

## 3. Letting the assistant guess from names

People name things for themselves. An account called "Main" or a customer called "Smith (new)" means something to whoever typed it. An assistant will read meaning into the name and may build an answer on that guess.

So our server has a separate tool that returns the facts about each account from a register we maintain. Its description says that account names are for display only, and the server's instructions tell the assistant to call it first.

Look for this in your own systems. If "everyone knows" that customers starting with X are closed, the assistant doesn't. Put it in a field.

## 4. Not saying what a number means

"Return: 8%" has several correct definitions, and they give different answers. The same goes for "revenue" (with or without VAT?), "active customer" and "late".

Our performance tool explains in its description how the return is worked out, and what is included and left out. It's dull to write. But without it, the assistant picks a likely definition and doesn't tell you that it had to choose.

Anthropic's [advice on writing tools](https://www.anthropic.com/engineering/writing-tools-for-agents) is to describe a tool as you would to a new colleague, spelling out the terms you normally take for granted. A quick test: give the description to someone outside your team, and ask them what the number means.

## 5. Giving errors the assistant can't act on

Our server switches off when nobody is using it, to save money, and takes several minutes to start again. To the assistant, that looks the same as a fault. The natural reactions are to retry at once, several times, or to report that the service is down. Both are wrong.

A server that is switched off can't explain itself, so the explanation has to live somewhere else. We put it in the assistant's own instructions: this error means asleep, starting takes about ten minutes, tell the user and don't keep retrying.

If something in front of your server is always on, let that answer instead. Compare these two replies:

```text
503 Service Unavailable
```

```text
The server is starting and needs about 10 minutes.
Do not retry now. Tell the user to ask again after that.
```

The second tells the assistant what to do next. Write every error that way. For a wrong date, say which format you expect. MCP has a [separate kind of error](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#error-handling) for problems the assistant can fix by itself, so use it for those.

## 6. Returning part of a list without saying so

Our activity tool returns at most 100 rows at a time. That limit protects you from slow, expensive answers, because everything a tool returns is text the model has to read. Some assistants set limits of their own too. Anthropic says Claude Code cuts tool replies at 25,000 tokens by default, a token being a piece of a word.

The risk is an assistant that adds up the first 100 rows and calls it the total. Three things help:

- State the limit in the tool's description, and offer filters such as date and type.
- Say in the reply when there is more: "Showing 100 of 340. Narrow the dates, or ask for the next 100."
- If people will ask for totals, provide a tool that returns the total. Databases add up better than language models do.

## 7. Assuming read-only means safe

A tool that can't change anything still hands private data to the assistant, and the assistant may have other tools.

Simon Willison calls the dangerous mix the [lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/): access to private data, exposure to text written by strangers, and a way to send information out. Suppose an assistant can read your accounts, open your email and send messages. A stranger's email can contain instructions, and the model may follow them.

Each connection can look safe when you review it alone, so look at them together. Before adding a tool, ask what the assistant can already read, whose text it sees, and where it can send things. If the answer covers all three, remove one, or split the work between separate assistants that don't share access.

## Before you connect your own system

- Can the login behind the server do anything you wouldn't want done?
- Does every figure carry a date and a definition?
- Which facts live only in names, or in someone's head?
- What does the assistant see when the system is down, slow or cut short?
- What else can this assistant read, and where can it send things?

Then ask it ten questions you already know the answers to. Where it gets one wrong, look at the tool's description and reply before you blame the model. That's often where the missing fact is.

We build and review MCP servers as part of our [agents and MCP apps](/services/#agents-and-mcp-apps) work. If you're about to connect an assistant to a system you depend on, [ask us to look it over](/#contact).
