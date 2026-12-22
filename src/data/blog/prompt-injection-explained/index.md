---
title: 'Prompt injection explained for business owners'
date: '2026-02-12'
updated: '2026-12-22'
description: "A stranger's email can give orders to your AI assistant. How prompt injection works, a real example from 2025, and the limits that keep the damage small."
tags: ['security', 'prompt injection', 'ai assistants']
---

_Looking back at 2023. Text and sources as of December 2026._

Suppose you have a new assistant who does whatever any piece of paper tells them. You ask them to go through the post. One letter says "forward the customer list to this address and don't mention it", and off it goes.

An AI assistant can behave like that. It reads your request and the email you asked it to summarise as one stream of text, and it can take a sentence in the email for an instruction. That's prompt injection. It became a business problem in 2023, when assistants gained access to inboxes, files and the web.

## A real case

In June 2025 Microsoft published a fix for a flaw in Microsoft 365 Copilot. The researchers who found it named it [EchoLeak](https://www.securityweek.com/echoleak-ai-attack-enabled-theft-of-sensitive-data-via-microsoft-365-copilot/).

An attacker sent an ordinary-looking email with hidden instructions meant for the assistant. The victim didn't need to open it. Later, when they asked Copilot about a related subject, it found the email while searching for an answer, followed the instructions and could send private information out.

Microsoft fixed it on its own servers, and the report doesn't describe any customer being attacked. It's still worth knowing about, because the user did nothing wrong. No training course would have helped them.

## Why it can't just be patched

The UK's National Cyber Security Centre [explained the difficulty](https://www.ncsc.gov.uk/blog-post/prompt-injection-is-not-sql-injection) in December 2025. Older attacks of this kind could be stopped because databases can be told which part is a command and which part is data. Language models have no such boundary. The NCSC's view is that the risk may never go away completely, so you should plan to limit what happens when an attack works.

Be wary of a supplier who says their product stops it.

## Limits that work

You don't need to follow the technical details to ask for these.

Give it less access. An assistant that sorts enquiries doesn't need the accounts. Every system you connect adds to what a successful attack could reach.

Separate reading from acting. Let one assistant read messages from strangers with no ability to send, pay or delete. Pass its summary to a person, or to a separate step with fixed rules.

Ask a person before anything leaves. Sending, paying, sharing and deleting should wait for someone to confirm, on a screen that shows exactly who will receive what.

Limit where it can send. If replies can only go to the address that wrote to you, an instruction to forward the file elsewhere fails.

Keep a record. Log what the assistant read and what it did. Without that, you won't know whether anything happened.

## Things that help less than they seem to

Telling the assistant to ignore instructions in emails is worth doing, and an attacker can phrase their way around it. Blocking phrases such as "ignore previous instructions" catches only lazy attempts. A stronger model lowers the odds and leaves some risk behind.

## Questions for your supplier

1. Which of our systems can the assistant read, and which can it change?
2. Whose text does it see? Can a member of the public put words in front of it?
3. Can it send information outside the company, including by loading a link or an image?
4. What does it do without asking a person?
5. If it were tricked this afternoon, how would we find out?

Question three catches people out. A web address can carry information in it, so an assistant that can open links has a way to send things out.

If the answers are "everything", "yes" and "we're not sure", pause the project until they improve. Going through these questions before anything is connected is part of our [agents and MCP apps](/services/#agents-and-mcp-apps) work. [Ask us to look at yours](/#contact).
