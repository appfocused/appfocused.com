---
title: 'WebMCP explained: how to let AI agents use your website'
date: '2026-06-09'
updated: '2026-12-22'
description: 'AI agents already click through websites, slowly and with mistakes. What WebMCP changes, which browsers support it in December 2026, and code we tested in Chrome.'
tags: ['webmcp', 'ai agents', 'computer use', 'web development']
---

People have started asking AI assistants to do things on websites for them: compare quotes, book a table, fill in a form. If your site takes bookings or enquiries, some of its visitors are now software acting for a customer.

There are three ways for that software to work with yours, and they differ a lot in cost and reliability. WebMCP is the newest. We tried it on a small quote form in December 2026 to see what's ready and what isn't.

## Three ways an agent can use your software

|              | How it works                                                        | What you have to build                    |
| ------------ | ------------------------------------------------------------------- | ----------------------------------------- |
| Computer use | The agent looks at screenshots, then clicks and types               | Nothing                                   |
| WebMCP       | Your page tells the agent what it can do and runs the action itself | Some JavaScript on pages you already have |
| MCP server   | The assistant talks to your systems directly, with no web page      | A server, sign-in and permissions         |

Computer use works on almost anything, including the old supplier portal that nobody will ever update. It's also the slowest and the least certain. Anthropic's [own documentation](https://platform.claude.com/docs/en/agents-and-tools/computer-use) lists slow responses, wrong clicks and trouble with spreadsheets among its limits, and recommends that a person confirms anything with real consequences.

An MCP server is the sturdiest option for your own staff and for regular jobs. We've written about [the mistakes to avoid](/blog/mcp-server-mistakes/) with those.

WebMCP sits between them. The customer has your page open and is signed in as normal. The agent uses the page through functions you've written for it, and the customer watches it happen.

## What it looks like in code

Our test page has a quote form with a service, a postcode and a date. We gave agents one tool, which fills in the form and stops there:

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

const outputSchema = {
  type: 'object',
  properties: { status: { type: 'string' } }
};
```

Leaving out the send step was deliberate. The proposed standard has a label for tools with serious consequences, but the question of how a page asks the user to confirm is [still open](https://github.com/webmachinelearning/webmcp#open-questions). For a form, the Send button already does that job.

## The browser won't check the answers for you

The list of services in that schema allows two values. We called the tool in Chrome 159 with a third, "painting", to see what would happen.

Chrome passed it straight through. Our first version then set the dropdown to a value it didn't have, which left it blank, and told the agent that the form was filled in.

The schema guides the model and nothing enforces it. The fix was to read each field back after setting it:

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

Now the agent hears "The form did not accept service: painting" and can go back to the customer. Your server should still check everything when the form is sent, as it does for people.

## Most of the examples online are out of date

The way a page registers its tools has moved twice. It began as `navigator.modelContext`, then became `document.modelContext`. In the [draft dated 18 December 2026](https://webmachinelearning.github.io/webmcp/) it's `window.toolManager`, with the description and schemas grouped under a new name.

Browsers haven't caught up. The copy of Chrome 159 we tested has `document.modelContext` and no `toolManager`, so code written to the latest draft does nothing there. This handles both:

```js
if ('toolManager' in window) {
  // The December 2026 draft
  await window.toolManager.registerTool({
    name,
    execute,
    naturalLanguageProperties: { description, inputSchema, outputSchema }
  });
} else if ('modelContext' in document) {
  // Chrome 159
  await document.modelContext.registerTool({
    name,
    description,
    inputSchema,
    outputSchema,
    execute
  });
}
```

We ran the Chrome 159 branch. No browser we had could run the other one, so that part follows the draft and is untested. In a browser with neither, the block is skipped and the form works as it always did.

## Who supports it today

As of December 2026, going by the project's [status page](https://github.com/webmachinelearning/webmcp/blob/main/implementation-status.md):

- Chrome and Edge are running origin trials. You register your site for a token, and the feature switches on for your visitors.
- Opera's built-in assistant [uses it](https://blogs.opera.com/news/2026/12/opera-is-the-first-browser-company-to-let-its-built-in-ai-work-with-websites-ai-tools-through-webmcp/), and the ChatGPT desktop app is listed as supporting it.
- Brave expects to ship it in January 2027.
- Safari's team [opposes the proposal](https://github.com/WebKit/standards-positions/issues/670). They'd rather see ordinary HTML improved, and they point to missing answers on consent.
- Mozilla's reviewer [proposed a neutral position](https://github.com/mozilla/standards-positions/issues/1412) for Firefox.

It's a draft from a community group and it isn't a web standard yet. Plan for the code to change again.

## Should you add it now?

For most small businesses, not yet as a project in its own right. The work that pays off today helps every kind of agent, and your human visitors as well:

- Use real form fields with labels, and real buttons and links. Agents that click through pages depend on them, and so do screen readers.
- Show errors as text next to the field.
- Put prices, areas covered and opening hours on the page as text, outside images and PDFs.
- Give each step its own confirmation that says what happened, such as "Request received, reference 1042".

If you run a web application with many options, or take a lot of bookings, a small trial makes sense. Choose one form, let the agent fill it in and leave the final click to the customer. Then watch what agents send you, because the odd requests will show you what your page doesn't explain.

We help businesses decide which of these routes is worth the money, and build it, as part of our [agents and MCP apps](/services/#agents-and-mcp-apps) work. [Send us your trickiest form](/#contact) and we'll tell you what we'd do with it.
