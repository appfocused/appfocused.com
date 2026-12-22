Some of our articles give advice that you may want to check. These are the tests behind it. We ran all of them on 22 December 2026, and the results describe the versions named here. Newer ones may behave differently.

## Live screens

This compares ways to draw a fast-changing table and chart. It goes with [Rust, WebAssembly and egui for real-time UIs](/blog/rust-webassembly-egui-benchmarks/).

You can [run the benchmark in your own browser](/test-results/live-screens/). It's a 5 MB page that starts by itself, takes a few minutes and lists its timings at the end.

- Versions: egui 0.38, React 19, Chrome 159.
- Machine: a cloud server with a 2.1 GHz Intel Xeon and no graphics card, so Chrome did all the drawing in software. That's hard on egui, which is designed for a graphics card. Compare the methods with each other, and don't treat the milliseconds as what your users will see.
- Method: every version gets the same made-up data. We measured the time from the start of a frame until the browser had finished its rendering work, took the median after a warm-up, and ran the whole set twice in opposite orders. Where the runs differed you'll see both figures.

### The table

It has 500 or 2,000 cells, and either every cell or 5% of them change on each frame. To reach 60 frames a second, all the work for a frame has to fit into 16.7 ms.

| Median ms per frame         | 500 cells, all change | 500 cells, 5% change | 2,000 cells, all change | 2,000 cells, 5% change |
| --------------------------- | --------------------- | -------------------- | ----------------------- | ---------------------- |
| Canvas 2D                   | 4.3 to 4.4            | 3.1 to 3.2           | 9.3 to 9.8              | 6.2                    |
| DOM, changed cells only     | 6.0 to 6.9            | 2.3 to 2.5           | 19.1 to 22.0            | 7.7 to 8.4             |
| React 19, memoised cells    | 6.6 to 7.2            | 2.7 to 2.9           | 23.8 to 29.1            | 8.4 to 8.8             |
| DOM, rebuilt with innerHTML | 7.3 to 8.5            | 7.5 to 8.2           | 25.6 to 27.8            | 24.9 to 28.3           |
| egui, painted text          | 12.9 to 13.7          | 10.8 to 11.5         | 26.6 to 27.7            | 17.9 to 18.1           |
| egui, label widgets         | 14.0 to 14.2          | 12.1 to 12.3         | 28.3 to 30.9            | 19.9 to 23.2           |

At 2,000 cells with everything changing, only Canvas 2D stays within the limit. React managed 31 to 35 frames a second, and egui with labels 32 to 34. The painted egui version spent about 11 ms of its time in WebAssembly and the other 15 ms or so getting pixels on the screen.

### The chart

It's a line of 100,000 points on a chart 1,200 pixels wide, with 1,000 new points on each frame. "Reduced" means one line per column of pixels, from its lowest value to its highest.

| 100,000 points, 1,000 new per frame | Median ms per frame |
| ----------------------------------- | ------------------- |
| SVG path, every point               | 32.7 to 33.7        |
| egui, reduced in Rust               | 18.8 to 19.2        |
| Canvas 2D, every point              | 11.1 to 11.3        |
| Canvas 2D, reduced in JavaScript    | 2.6 to 2.7          |

In the egui version, our Rust code took under 1 ms. The rest was drawing without a graphics card.

### The calculation alone

This is the reduction by itself, with no drawing.

| Points    | JavaScript      | Rust in WebAssembly |
| --------- | --------------- | ------------------- |
| 100,000   | 0.34 to 0.46 ms | 0.32 to 0.36 ms     |
| 1,000,000 | 2.28 to 2.96 ms | 1.62 to 1.98 ms     |

### Size and problems

- Our egui build was 1.34 MB after compression, or 1.02 MB without its built-in fonts. React with ReactDOM was about 69 KB.
- Every digit first appeared as an empty box, because we used egui without its `eframe` wrapper. Adding the `default_fonts` feature fixed it.
- Chrome refused to load the module after we ran `wasm-opt --all-features`, which had used features that Chrome doesn't support. Name only the features you need.

## A form that AI agents can fill in

This goes with [WebMCP explained](/blog/webmcp-ai-agents-website/). We gave agents one tool on a small quote form and called it in Chrome 159.

- The tool's schema allows two services. We sent a third, "painting", and Chrome passed it straight through.
- Our first version then set the dropdown to a value it didn't have, which left it blank, and told the agent that the form was filled in.
- The version in the article reads each field back. It answered: "The form did not accept service: painting. Ask the customer."
- This copy of Chrome had `document.modelContext` and no `window.toolManager`, the name used in the [draft dated 18 December 2026](https://webmachinelearning.github.io/webmcp/). Code written only to that draft did nothing there.

## A screen inside an AI chat

This goes with [MCP Apps](/blog/mcp-apps-interface-inside-ai-chat/). We ran the overdue invoices example in a small test page that plays the part of the chat, with version 2 of `@modelcontextprotocol/ext-apps` and made-up customers.

- The screen opened inside the chat and listed the three invoices, ready to tick and approve.
- The `send-reminders` tool, marked as visible only to the screen, was still in the raw list of tools that the server returns. A program that connects directly can see it.
- The page with everything bundled came to 227 KB, most of it the library.

## An MCP server without sessions

This goes with [MCP went stateless](/blog/mcp-stateless-server-migration/). We ran the quote server from the article with version 2.6 of `@modelcontextprotocol/server`.

- We started a quote on one copy of the server and added a line on a second copy. It worked with no special routing.
- An old-style hello and an old-style tool call both worked. The old client got no session ID back.
- With `legacy: 'reject'`, the old client got a 400 error that listed the supported versions.
- A request without the tool name in its headers was refused:

```text
400 Bad Request
the request headers and body disagree: ... the required Mcp-Name header is absent
```

## Checking an AI reply with Zod

This goes with [Never trust data at the edge of your app](/blog/validate-api-and-ai-data/). We ran the article's check with Zod 4.6.7.

- A reply with the total as the text "1,240.00" and the date as 31/01/2027 was refused, with one message for each field.
- A reply with the total ten times too high passed.

## Building our 2020 website again

This goes with [Why an old website stops building](/blog/website-wont-build-lockfile/). We went back to the code of our previous site, last changed in March 2020.

- On Node 22, installation stopped at an image library called sharp, which tries to compile itself against Node's internals.
- On Node 12, which the project used at the time, installation finished: 2,717 packages, 65 warnings about outdated ones, and 590 MB on disk.
- The build then crashed in under three seconds:

```text
ERROR  Cannot read property 'messages' of undefined
node_modules/gatsby/node_modules/gatsby-cli/lib/reporter/loggers/ink/index.js
```

Gatsby was fixed at 2.18.21, but it asks for its command line helper with `^2.8.26`. We got version 2.19.3, and the two didn't work together.
