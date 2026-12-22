---
title: 'MCP Apps: how to put a working screen inside Claude or ChatGPT'
date: '2026-03-12'
updated: '2026-12-22'
description: 'MCP Apps let your software show buttons, forms and charts inside an AI chat. How the iframe works, code from a working example, and where it goes wrong.'
tags: ['mcp apps', 'mcp', 'ai agents', 'ui']
---

Ask an AI assistant which invoices are overdue and it will write you a list. Then you have to act on that list, so you open the accounts package, search for each customer again and send the reminders from there. The assistant did the easy half.

MCP Apps close that gap. When the assistant calls one of your tools, your software can send back a small interactive screen as well as text. The screen appears in the conversation, and the user ticks boxes and presses buttons without leaving the chat.

We built one to see how it holds up. It lists overdue invoices and lets you choose which customers to chase:

![A chat with an embedded panel listing three overdue invoices, two of them ticked, and an Approve reminders button](./overdue-invoices-mcp-app.png)

This is the version we ran in December 2026, in a small test page of ours that plays the part of the chat, with made-up customers. Claude, ChatGPT and VS Code each put their own frame around the same thing.

## How it works

MCP is the standard that lets an assistant use your software through a list of _tools_. If that's new to you, our post on [MCP server mistakes](/blog/mcp-server-mistakes/) covers the basics. MCP Apps is an [official extension](https://modelcontextprotocol.io/extensions/apps/overview) to it, first released in January 2026.

A tool can now carry the address of an HTML page, which your server also provides. When the assistant calls the tool, the chat application fetches that page and shows it in a sandboxed iframe. An iframe is a web page inside another page. Sandboxed means it can't read the conversation around it, see cookies or take over the window.

All traffic between your page and the chat goes through messages that the chat application can inspect and refuse. If your page wants to call a tool on your server, it has to ask the chat application to do it.

On the server, the link between tool and page is one line:

```ts
const resourceUri = 'ui://invoices/approve.html';

registerAppTool(
  server,
  'show-overdue-invoices',
  {
    description:
      'Shows overdue invoices so the user can choose which to chase.',
    inputSchema: z.object({}),
    _meta: { ui: { resourceUri } }
  },
  async () => ({
    content: [{ type: 'text', text: asPlainText(overdue) }],
    structuredContent: { invoices: overdue }
  })
);
```

Inside the iframe, a small library handles the messages:

```ts
const app = new App({ name: 'Overdue invoices', version: '1.0.0' });

app.ontoolresult = (result) => {
  showInvoices(result.structuredContent.invoices);
};

app.connect();
```

The examples use version 2 of the `@modelcontextprotocol/ext-apps` package. It moved to new MCP packages, so tutorials written for version 1 import from places that no longer match.

## Keep the send button away from the model

Our example has a second tool, `send-reminders`. The model has no business calling it. Only a person pressing the button should.

There is a setting for that:

```ts
_meta: { ui: { resourceUri, visibility: ['app'] } }
```

With `visibility: ['app']`, the [specification](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx) says the chat application must leave the tool out of the list it gives the model. The model never learns that it exists, while the page can still call it.

Two cautions. The setting is enforced by the chat application, so your server still has to check who is asking and whether they may send reminders for those invoices. We also logged the raw tool list in our test, and the "hidden" tool was there for any program that connects directly. Treat it as a way to keep the model on track and do your access control on the server as usual.

## Tell the assistant what the user did

This one is easy to miss, because everything looks fine on screen.

The user unticks a customer, approves the other two and then types "when did we last write to them?" The assistant has no idea who "them" is. It saw the original list of three and nothing since. The ticking and approving happened in your iframe.

So the page has to report back:

```ts
await app.updateModelContext({
  content: [
    {
      type: 'text',
      text:
        `The user approved reminders for ${queued.join(', ')}. ` +
        'They are queued, not yet delivered.'
    }
  ]
});
```

Each update replaces the one before it. Send the full current state every time, or the assistant will only know about the last click. And word it carefully. If the reminders are only queued, say so, or the assistant will tell your customer service team that they've gone.

## Always send text too

Some chat applications can't show these screens, and support in the others changes often. The fallback is the plain text in `content`. In our example that's one line per invoice with the number, customer, amount and age, which is enough to carry on the conversation.

If the text says "See the panel above", someone without the panel gets nothing, and neither does the model.

## Problems you're likely to hit

### Nothing appears

Anthropic's [troubleshooting page](https://claude.com/docs/connectors/building/mcp-apps/troubleshooting.md) puts this down to a missing `app.connect()` or a page with no height. Set your handlers before you connect, and give the page some content while it waits for data.

### It works with ten rows and breaks with ten thousand

Claude moves tool results of more than about 150,000 characters into a file, so your page never receives the data. Send the first page and let the screen ask for more.

### Scripts or fonts don't load

The iframe blocks outside addresses unless you list them. We bundled everything into a single HTML file, which came to 227 KB, most of it the library. That's quick to load and saves a round of debugging.

### It works in one assistant only

ChatGPT supports the shared standard and adds features of its own under `window.openai`. [OpenAI's advice](https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt) is to build on the standard first and check for each extra before using it. We'd do the same.

## Is it worth building?

It suits short decisions that need a bit of looking: approving a batch, picking a time slot, checking a quote before it goes out, narrowing down a chart. The user is already in the conversation and wants to finish there.

It's a poor fit for work people do all day. Nobody wants to run a warehouse from a box in a chat window. Keep the full application for that and link to it.

If you already have an MCP server, start with the tool whose answer people most often copy into another system. That copying is the step a small screen can remove.

We design and build [agents and MCP apps](/services/#agents-and-mcp-apps) for small and medium-sized businesses. If there's a job your team keeps finishing in another window, [tell us about it](/#contact).
