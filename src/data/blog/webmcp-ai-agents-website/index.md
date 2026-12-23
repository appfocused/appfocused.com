---
title: 'WebMCP explained: how to let AI agents use your website'
date: '2026-07-23'
updated: '2026-12-22'
description: 'AI agents already click through websites, slowly and with mistakes. What WebMCP changes, how to write a safe tool for a form, and whether to add it yet.'
tags: ['webmcp', 'ai agents', 'computer use', 'web development']
---

People have started asking AI assistants to do things on websites for them: compare quotes, book a table, fill in a form. If your site takes bookings or enquiries, some of its visitors are now software acting for a customer.

There are three ways for that software to work with yours, and they differ a lot in cost and reliability. WebMCP is the newest, and it's still a draft.

## Three ways an agent can use your software

|              | How it works                                                        | What you have to build                    |
| ------------ | ------------------------------------------------------------------- | ----------------------------------------- |
| Computer use | The agent looks at screenshots, then clicks and types               | Nothing                                   |
| WebMCP       | Your page tells the agent what it can do and runs the action itself | Some JavaScript on pages you already have |
| MCP server   | The assistant talks to your systems directly, with no web page      | A server, sign-in and permissions         |

Computer use works on almost anything, including the old supplier portal that nobody will ever update. It's also the slowest and the least certain. Anthropic's [own documentation](https://platform.claude.com/docs/en/agents-and-tools/computer-use) lists slow responses, wrong clicks and trouble with spreadsheets among its limits, and recommends that a person confirms anything with real consequences.

An MCP server is the sturdiest option for your own staff and for regular jobs. Related: [MCP server mistakes to avoid](/blog/mcp-server-mistakes/).

WebMCP sits between them. The customer has your page open and is signed in as normal. The agent uses the page through functions you've written for it, and the customer watches it happen.

## What it looks like in code

Take a quote form with a service, a postcode and a date. Give agents one tool, which fills in the form and stops there:

```js
const name = 'fill-quote-form';
const description =
  'Fills in the quote form on this page. It does not send it: ' +
  'the customer checks the details and presses Send.';

const inputSchema = {
  type: 'object',
  properties: {
    service: { type: 'string', enum: ['boiler service', 'repair'] },
    postcode: {
      type: 'string',
      description: 'UK postcode, as the customer gave it'
    },
    date: { type: 'string', description: 'Preferred day, YYYY-MM-DD' }
  },
  required: ['service', 'postcode']
};
```

Leave out the send step on purpose. Somebody has to confirm anything with real consequences, and on a form the Send button already does that job.

## Check the answers yourself

The list of services in that schema allows two values. An agent can still send a third, such as "painting". The schema tells the model what you'd like. Treat it as guidance, and don't count on the browser to enforce it.

A careless version of the tool would set the dropdown to a value it doesn't have, which leaves it blank, and then tell the agent that the form is filled in. So read each field back after setting it:

```js
async function execute(input) {
  const rejected = [];
  for (const [name, value] of Object.entries(input)) {
    const field = form.elements.namedItem(name);
    if (!field) continue;
    field.value = value;
    if (field.value !== value) rejected.push(`${name}: ${value}`);
  }
  return rejected.length
    ? {
        status: `The form did not accept ${rejected.join(', ')}. Ask the customer.`
      }
    : {
        status:
          'Filled in but not sent. Ask the customer to check it and press Send.'
      };
}
```

With this version the agent hears "The form did not accept service: painting" and can go back to the customer. Your server should still check everything when the form is sent, as it does for people.

Added later: [this form tested in Chrome](/test-results/#a-form-that-ai-agents-can-fill-in), with the date and version.

## Registering the tool

The page then offers the tool to the browser:

```js
if ('modelContext' in document) {
  await document.modelContext.registerTool({
    name,
    description,
    inputSchema,
    execute
  });
}
```

In a browser without WebMCP the block is skipped, and the form works as it always did.

Check this part against [the current draft](https://webmachinelearning.github.io/webmcp/) before you copy it. The interface began as `navigator.modelContext`, so many examples online use a name that has since moved. Keep the registration in one small function, apart from the code that fills in the form, and the next change will take minutes.

## Who supports it

Chrome is running it as an origin trial. You register your site for a token, and the feature switches on for your visitors. For the other browsers, see the project's [status page](https://github.com/webmachinelearning/webmcp/blob/main/implementation-status.md), which its authors keep up to date.

It's a draft from a community group and it isn't a web standard. Plan for the code to change again.

## Should you add it now?

For most small businesses, not yet as a project in its own right. The work that pays off today helps every kind of agent, and your human visitors as well:

- Use real form fields with labels, and real buttons and links. Agents that click through pages depend on them, and so do screen readers.
- Show errors as text next to the field.
- Put prices, areas covered and opening hours on the page as text, outside images and PDFs.
- Give each step its own confirmation that says what happened, such as "Request received, reference 1042".

If you run a web application with many options, or take a lot of bookings, a small trial makes sense. Choose one form, let the agent fill it in and leave the final click to the customer. Then watch what agents send you, because the odd requests will show you what your page doesn't explain.

We help businesses decide which of these routes is worth the money, and build it, as part of our [agents and MCP apps](/services/#agents-and-mcp-apps) work. [Send us your trickiest form](/#contact) and we'll tell you what we'd do with it.
