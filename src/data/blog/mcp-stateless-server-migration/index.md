---
title: 'MCP went stateless: how to move your server off sessions'
date: '2026-10-08'
updated: '2026-12-22'
description: 'The July 2026 version of MCP removed sessions. What breaks in an existing server, how to keep state with a handle, and how to serve old and new clients.'
tags: ['mcp', 'typescript', 'ai agents', 'how-to']
---

MCP is the standard that lets AI assistants use your software. Its [July 2026 version](https://blog.modelcontextprotocol.io/posts/2026-07-28/) removed sessions, and with them the opening handshake that every connection used to start with.

If you run an MCP server that remembers anything between calls, you'll have to change it. The examples here use version 2 of the TypeScript package, `@modelcontextprotocol/server`.

## Why sessions went

Under the old version, a client said hello, and the server gave it an ID to send with every later request. What the server remembered about that client usually sat in the memory of one machine.

So the next request had to reach the same machine. With two copies of the server behind a load balancer, you needed special routing, and restarting a machine lost its conversations.

Now each request carries everything needed to understand it, including the protocol version and who is calling. Any copy of the server can answer.

## State becomes something you pass around

The protocol no longer remembers, so your tools have to. The suggested way is to return an ID from one tool and ask for it in the next. Here's a server that builds up a quote:

```ts
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

function createServer() {
  const server = new McpServer({ name: 'quotes', version: '1.0.0' });

  server.registerTool(
    'start_quote',
    {
      description: 'Starts a quote. Pass the returned quoteId to add_line.',
      inputSchema: z.object({})
    },
    async () => {
      const quoteId = await quotes.create();
      return { content: [{ type: 'text', text: JSON.stringify({ quoteId }) }] };
    }
  );

  server.registerTool(
    'add_line',
    {
      description: 'Adds a line to a quote.',
      inputSchema: z.object({ quoteId: z.string(), item: z.string() })
    },
    async ({ quoteId, item }) => {
      const lines = await quotes.addLine(quoteId, item);
      if (!lines) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: 'No quote with that ID. Call start_quote first.'
            }
          ]
        };
      }
      return { content: [{ type: 'text', text: JSON.stringify({ lines }) }] };
    }
  );

  return server;
}

export const handler = createMcpHandler(createServer);
```

`quotes` stands for your own storage, and it has to be shared by all copies of the server. A `Map` in memory puts you back where you started.

The test that matters is to run two copies side by side, start a quote on the first and add a line on the second. It should work with no special routing. Added later: [this server going through that test](/test-results/#an-mcp-server-without-sessions) and the checks below.

## An ID isn't a permission

The model can see the ID and so can anything else in the conversation. Before you use it, check that the quote belongs to the person who is signed in. Make the ID long and random, and let old ones expire.

Watch out for repeats too. A client may send a request again if the reply got lost, and being stateless doesn't stop the line being added twice. Accept a request key for anything that costs money.

## Headers now have to match

Requests must name the method and the tool in their headers as well as in the body, so that a gateway can route them without opening the message. If the two disagree, or the tool name is missing from the headers, the server refuses with a 400 error.

The official packages add the headers for you. You'll run into this if you've written your own client, or if a proxy in front of your server removes headers it doesn't recognise. Check the proxy first.

## Serving old clients and new ones

Your users won't all update on the same day. `createMcpHandler` answers both kinds by default. An old client gets no session ID back, though, so anything that depended on one will still break.

If you'd rather refuse old clients, there's a setting:

```ts
createMcpHandler(createServer, { legacy: 'reject' });
```

They then get an error instead of an answer. If some of your clients still need real sessions, the [migration guide from the Agentic AI Foundation](https://aaif.io/blog/migrate-sessions-to-stateless-requests-with-mcp-2026-07-28) suggests running the old server next to the new one for a while.

## A sensible order

1. Search your server for the session ID, and list everything stored under it.
2. Move each item to a database, a returned ID, or the bin. Some of it won't be needed.
3. Do that while you're still on the old version. The change is safe there, and you can test it by itself.
4. Upgrade the package and keep support for old clients on.
5. Run two copies with no special routing and go through your main tasks.
6. Watch how many old clients still call, and decide when to stop.

Also check whether you use sampling, roots or logging. They're deprecated in this version and will keep working for at least a year.

If your server has only tools that look things up, step four may be the whole job. If it holds baskets, drafts or uploads, allow more time. We build and upgrade MCP servers as part of our [agents and MCP apps](/services/#agents-and-mcp-apps) service, and we've listed [other mistakes to check for](/blog/mcp-server-mistakes/) while you're in there. [Ask us about yours](/#contact).
