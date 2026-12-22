---
title: 'What makes a web page feel slow: Core Web Vitals in plain English'
date: '2025-03-04'
updated: '2026-12-22'
description: 'What LCP, INP and CLS measure, the thresholds Google uses, and which fixes to try first when your website feels slow. A guide for owners and their developers.'
tags: ['performance', 'core web vitals', 'seo']
---

_Looking back at 2021. Text and sources as of December 2026._

In 2021 Google began using a set of page experience measurements, the Core Web Vitals, in its search results. For the first time, many business owners had a score for something they'd only been able to describe as "the site feels slow".

The measurements have changed since, and one has been replaced. Here is what they mean as of December 2026, and what we'd fix first.

## The three measurements

| Name                           | The question it answers                               | Good                     |
| ------------------------------ | ----------------------------------------------------- | ------------------------ |
| LCP, Largest Contentful Paint  | When can I see the main thing on the page?            | 2.5 seconds or less      |
| INP, Interaction to Next Paint | When I tap something, how soon does the screen react? | 200 milliseconds or less |
| CLS, Cumulative Layout Shift   | Does the page jump around while I'm reading?          | 0.1 or less              |

These come from [Google's own guide](https://web.dev/articles/vitals). A page passes when at least 75% of visits meet the target, counted separately for phones and computers. So your own fast laptop on office broadband tells you little. The slowest quarter of your visitors decide the result.

INP is the newer one. It [replaced an earlier measurement](https://web.dev/blog/inp-cwv-launch), First Input Delay, in March 2024. The old one looked only at the first tap and only at the wait before the page began to respond. INP looks at taps throughout the visit and includes the time until something changes on screen. Sites that passed before can fail now without having changed.

## Start with real visits

There are two kinds of speed test. A lab test, such as Lighthouse, loads your page once on a simulated device. Field data comes from people using your site.

Use field data to decide whether you have a problem, and the lab test to find its cause. [PageSpeed Insights](https://pagespeed.web.dev) shows both, if your site has enough visitors. If the two disagree, trust the visitors.

## If the main content appears late

Find out which element is counted. It's often a large photo at the top. Then check these in order:

1. Is the server slow to answer? Nothing else can start until it does.
2. Is the image far bigger than its space on a phone? Serve several sizes and let the browser pick.
3. Is the top image set to load lazily? That setting is right for pictures further down and wrong for the first one.
4. Is the image added by JavaScript? The browser can't request it until the script has run. Put it in the HTML.

## If taps feel stuck

The cause is nearly always JavaScript keeping the browser busy. Look at other people's scripts first: chat widgets, tag managers, heat maps and A/B tests. Ask who reads the reports each one produces. We'd remove any that nobody can name a reader for.

After that, show a response before doing the work. If a filter takes half a second, mark it as selected at once and update the results afterwards.

## If the page jumps

Give every image, advert and embedded video a width and height, so that the browser keeps the space free. Leave room for cookie banners and notices instead of pushing the page down. These fixes are quick, and visitors notice them.

## How much does it matter for search?

Less than useful content does. [Google says](https://developers.google.com/search/docs/appearance/page-experience) its ranking systems use these scores, and also that it shows the most relevant page even when the experience is poor. The better reason is the visitor who taps "Book", sees nothing happen and leaves.

For pages with thousands of live values, the usual advice isn't enough. We later [benchmarked React, Canvas and Rust](/blog/rust-webassembly-egui-benchmarks/) for that case.

If your site is slow and you can't tell which supplier is responsible, that's a good question for a [cost and software review](/services/#cost-and-software-review). [Send us the address](/#contact).
