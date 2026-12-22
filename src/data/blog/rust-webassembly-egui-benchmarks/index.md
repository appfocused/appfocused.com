---
title: 'Rust, WebAssembly and egui for real-time UIs: when are they worth it?'
date: '2025-10-14'
updated: '2026-12-22'
description: 'A live dashboard is slow and someone suggests Rust. What WebAssembly and egui speed up, what they cost, and the simpler fixes to try before a rewrite.'
tags: ['rust', 'webassembly', 'egui', 'performance', 'ui']
---

A live dashboard gets slow in a familiar way. It starts with a few numbers that update every second. Then somebody adds more rows, a faster feed and a chart, and scrolling begins to stutter. At that point a rewrite in Rust sounds tempting.

Sometimes it's the right call. More often the screen is drawing far more than anyone can see, and any language will be slow at that. Here is how to tell the difference.

Added later: a [live screen benchmark](/test-results/#live-screens) of React, plain DOM, Canvas and egui, with the date, versions and machine. You can run it in your own browser.

## Where the time goes

To reach 60 frames a second, all the work for a frame has to fit into 16.7 ms. That work has three parts:

1. Your code decides what to show.
2. The browser works out where everything goes, which is called layout.
3. The browser paints the pixels.

Rust in WebAssembly, a compact binary format that browsers run at close to native speed, can only help with the first part. If your page spends its time on layout, faster code won't fix it.

## Canvas, React and egui work differently

A page built from HTML elements gives the browser a lot to track. Changing the text in one table cell is cheap. Changing 2,000 cells on every frame means 2,000 small updates, and then layout and painting.

React adds a comparison step in front of that. With memoised cells it leaves the unchanged ones alone, so it does well when only a few values move. When everything moves, there's nothing to skip.

A canvas is one element. You draw the text yourself, and the browser has no cells to lay out. You also give up text selection, links and screen reader support inside it, unless you build them again.

[egui](https://github.com/emilk/egui) is a user interface library for Rust. It draws the whole interface into one canvas through the graphics card. It's an _immediate mode_ library, which means your code describes the entire screen again on every frame. That suits data that never stops changing. It also means you pay for the entire screen when only one number has moved.

## Draw less first

Say a chart is 1,200 pixels wide and has 100,000 points. That's about 83 points for every column of pixels, and nobody can see them separately.

So reduce them. For each column, find the lowest and highest value and draw one line between them. Spikes survive, which they wouldn't if you averaged. Here is the whole trick in JavaScript:

```js
function minMax(points, width, out) {
  for (let x = 0; x < width; x++) {
    const start = Math.floor((x * points.length) / width);
    const end = Math.floor(((x + 1) * points.length) / width);
    let low = Infinity;
    let high = -Infinity;
    for (let i = start; i < end; i++) {
      if (points[i] < low) low = points[i];
      if (points[i] > high) high = points[i];
    }
    out[2 * x] = low;
    out[2 * x + 1] = high;
  }
}
```

The browser now draws 1,200 short lines where it had 100,000 points to join up. There's no new language and no new build step. Keep `points` and `out` as `Float32Array`s so the loop stays quick and creates no garbage.

The same idea works for tables. Build only the rows in view, and update only the cells that changed.

## When Rust itself helps

A simple loop over a typed array, like the one above, is something JavaScript engines already compile well. Don't expect much from moving it.

WebAssembly has more to offer when the calculation is heavy, such as decoding a binary feed, pricing or simulation, or when you already have the code in Rust or C++. Measure your own calculation before you decide.

You can also mix them. Rust can do the calculation while HTML and a canvas do the display. That keeps your existing interface and puts WebAssembly on the one part that needs it.

## What egui costs you

- It's a much bigger download than React, because the interface library and its fonts come with your code. That's acceptable for an internal tool people keep open all day, and a poor deal for a public page.
- Screen readers struggle with it. egui's desktop screen reader support [doesn't cover the web](https://github.com/emilk/egui#what-about-accessibility-such-as-screen-readers), where it has only an experimental reader. Text inside a canvas is also invisible to search engines, find-in-page and AI agents that read the page.
- Long scrolling lists need care. Everything you describe gets laid out on each frame. Use `ScrollArea::show_rows`, which builds only the rows in view.
- It depends on a graphics card. Try it on the kind of machine your users have, including remote desktops, where there may not be one.

## Which one should you use?

| Your situation                                           | Where we'd start                                                |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| Up to a few hundred live values                          | Your current framework, with unchanged cells skipped            |
| Thousands of values, all moving                          | A canvas for the busy area, HTML for everything around it       |
| Long time series                                         | Reduce to one low and one high per pixel, then draw on a canvas |
| Heavy calculation in the browser                         | Rust in WebAssembly, in a worker, with your existing interface  |
| An internal tool by a Rust team, dense and always moving | egui                                                            |

egui does have a good case in that last row. You write the interface and the logic in one language, share code with the desktop version, and have no state to keep in sync between the two. Those are reasons to choose it even when it isn't the fastest at drawing text.

## Before you rewrite anything

1. Record a slow moment in the browser's Performance panel. See whether the time goes on your code, on layout or on painting.
2. Count updates. If the feed sends 500 messages a second, store them and draw once per frame.
3. Skip what hasn't changed, then reduce what can't be seen.
4. Measure again on the slowest machine your users have.
5. If your own calculation is still at the top, move that one function to Rust.

Many slow screens are fixed by step three, at a small part of the cost of a rewrite.

Speeding up a slow screen, or finding out that a rewrite isn't needed, is part of our [cost and software review](/services/#cost-and-software-review). If your team has a dashboard that can't keep up, [tell us what it shows and how often it changes](/#contact).
