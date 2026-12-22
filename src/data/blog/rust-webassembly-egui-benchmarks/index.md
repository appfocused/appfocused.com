---
title: 'Rust, WebAssembly and egui for real-time UIs: benchmarks against React and Canvas'
date: '2025-11-18'
updated: '2026-12-22'
description: 'We drew the same live table and chart in React, plain DOM, Canvas and egui, and timed every frame. What Rust and WebAssembly sped up, and what they did not.'
tags: ['rust', 'webassembly', 'egui', 'performance', 'ui']
---

A live dashboard gets slow in a familiar way. It starts with a few numbers that update every second. Then somebody adds more rows, a faster feed and a chart, and scrolling begins to stutter. At that point a rewrite in Rust sounds tempting.

We wanted numbers before giving anyone that advice, so we built the same two screens several ways and timed them. In our test Rust did the arithmetic a little faster than JavaScript. The full egui version was slower than a plain canvas, and the biggest gain came from drawing less.

## What we compared

[egui](https://github.com/emilk/egui) is a user interface library for Rust. In a browser it's compiled to WebAssembly, a compact binary format that browsers run at close to native speed. It then draws the whole interface into one canvas through the graphics card. There are no HTML elements for the browser to lay out.

It's an _immediate mode_ library, which means your code describes the entire screen again on every frame. That suits data that never stops changing. It also means you pay for the entire screen when only one number has moved.

The two screens were:

- a table of prices with 500 or 2,000 cells, where either every cell or 5% of them change on each frame
- a line chart of 100,000 points, with 1,000 new points arriving on each frame

Every version gets the same made-up data. We measured the time from the start of a frame until the browser had finished its rendering work, took the median of 60 frames after a warm-up, and ran the whole set twice in opposite orders. Where the runs differed you'll see both figures.

One warning before the tables. We took these measurements in December 2026, on egui 0.38, React 19 and Chrome 159. The test machine was a cloud server with a 2.1 GHz Intel Xeon and no graphics card, so Chrome did all the drawing in software. That's hard on egui, which is designed for a graphics card. Expect it to do better on a normal laptop. Compare the methods with each other here, and don't treat the milliseconds as what your users will see.

## The live table

To reach 60 frames a second, all the work for a frame has to fit into 16.7 ms.

| Median ms per frame         | 500 cells, all change | 500 cells, 5% change | 2,000 cells, all change | 2,000 cells, 5% change |
| --------------------------- | --------------------- | -------------------- | ----------------------- | ---------------------- |
| Canvas 2D                   | 4.3 to 4.4            | 3.1 to 3.2           | 9.3 to 9.8              | 6.2                    |
| DOM, changed cells only     | 6.0 to 6.9            | 2.3 to 2.5           | 19.1 to 22.0            | 7.7 to 8.4             |
| React 19, memoised cells    | 6.6 to 7.2            | 2.7 to 2.9           | 23.8 to 29.1            | 8.4 to 8.8             |
| DOM, rebuilt with innerHTML | 7.3 to 8.5            | 7.5 to 8.2           | 25.6 to 27.8            | 24.9 to 28.3           |
| egui, painted text          | 12.9 to 13.7          | 10.8 to 11.5         | 26.6 to 27.7            | 17.9 to 18.1           |
| egui, label widgets         | 14.0 to 14.2          | 12.1 to 12.3         | 28.3 to 30.9            | 19.9 to 23.2           |

At 500 cells everything runs at about 60 frames a second, and the choice of technology makes no difference that a user would notice.

At 2,000 cells with everything changing, only Canvas 2D stays within the limit. React managed 31 to 35 frames a second, and egui with labels 32 to 34.

The 5% column is closer to most real dashboards. React with memoised cells drops from about 26 ms to under 9 ms, because it leaves the unchanged cells alone. Rebuilding the table saves nothing, since it throws every cell away regardless. egui falls less than React does because it still lays out all 2,000 cells.

We also timed our own code separately from the browser's rendering. With 2,000 cells all changing, the painted egui version spent about 11 ms in WebAssembly and the other 15 ms or so getting pixels on the screen. A graphics card should cut the second part. It won't cut the first.

## The chart, where the big win was

| 100,000 points, 1,000 new per frame | Median ms per frame |
| ----------------------------------- | ------------------- |
| SVG path, every point               | 32.7 to 33.7        |
| egui, reduced in Rust               | 18.8 to 19.2        |
| Canvas 2D, every point              | 11.1 to 11.3        |
| Canvas 2D, reduced in JavaScript    | 2.6 to 2.7          |

The egui row needs a caveat. Our Rust code took under 1 ms of that time, and the rest was drawing without a graphics card.

The chart is 1,200 pixels wide, so 100,000 points means about 83 points for every column of pixels. Nobody can see them separately. "Reduced" means that for each column we find the lowest and highest value and draw one line between them. Spikes survive, which they wouldn't if you averaged.

Here is the whole trick in JavaScript:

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

Those few lines made the canvas chart about four times faster, with no new language and no new build step. Keep `points` and `out` as `Float32Array`s so the loop stays quick and creates no garbage.

## How much did Rust itself help?

To find out, we timed that reduction alone, with no drawing:

| Points    | JavaScript      | Rust in WebAssembly |
| --------- | --------------- | ------------------- |
| 100,000   | 0.34 to 0.46 ms | 0.32 to 0.36 ms     |
| 1,000,000 | 2.28 to 2.96 ms | 1.62 to 1.98 ms     |

Rust was between 1.1 and 1.5 times faster. On a million points that saves up to a millisecond per frame. A simple loop over a typed array is something JavaScript engines already compile well.

WebAssembly has more to offer when the calculation is heavy, such as decoding a binary feed, pricing or simulation, or when you already have the code in Rust or C++. Measure your own calculation first, because ours was deliberately simple.

You can also mix them. Rust can do the calculation while HTML and a canvas do the display. That keeps your existing interface and puts WebAssembly on the one part that needs it.

## What egui costs you

- It's a bigger download. Our egui build was 1.34 MB after compression, or 1.02 MB without its built-in fonts. React with ReactDOM was about 69 KB. That's acceptable for an internal tool people keep open all day, and a poor deal for a public page.
- Screen readers struggle with it. egui's desktop screen reader support [doesn't cover the web yet](https://github.com/emilk/egui#what-about-accessibility-such-as-screen-readers), where it has only an experimental reader. Text inside a canvas is also invisible to search engines, find-in-page and AI agents that read the page.
- Long scrolling lists need care. Everything you describe gets laid out on each frame. Use `ScrollArea::show_rows`, which builds only the rows in view.

Two problems cost us time during the build. Every digit first appeared as an empty box, because we used egui without its `eframe` wrapper and recent versions no longer switch the fonts on for you there. Adding the `default_fonts` feature fixed it. Then Chrome refused to load the module after we ran `wasm-opt --all-features`, which had used features that Chrome doesn't support. Name only the features you need.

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
