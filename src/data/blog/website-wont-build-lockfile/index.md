---
title: "Why our 2020 website wouldn’t build in 2026"
date: '2026-12-22T13:15:00.000Z'
description: "We tried to rebuild a six-year-old Gatsby site from its original code. What broke, why pinned versions weren't enough, and how to keep a project buildable."
tags: ['maintenance', 'npm', 'web development']
---

_Looking back at 2020, written in December 2026._

The last change to our old website was made in March 2020. In December 2026, with its replacement already live, we went back to the old code to see whether it would still build.

It wouldn't. The way it failed is a useful lesson for anyone who owns software that "just works" and hasn't been touched for a while.

## What happened

On a current version of Node (22, the program that runs JavaScript tools), installation stopped at an image library called sharp. The 2020 version tries to compile itself against Node's internals, and those have changed too much since.

So we went back to Node 12, which the project used at the time. This time installation finished: 2,717 packages, 65 warnings about outdated ones, and 590 MB on disk for a small company website.

Then we ran the build. It crashed in under three seconds, before it had looked at a single page:

```text
ERROR  Cannot read property 'messages' of undefined
node_modules/gatsby/node_modules/gatsby-cli/lib/reporter/loggers/ink/index.js
```

The crash was in the code that prints progress messages.

## We had pinned the versions

The project listed 72 packages, and 68 of them had an exact version. Gatsby was fixed at 2.18.21. That looks careful.

But those 72 packages bring in more than 2,600 others, and their versions weren't fixed anywhere. Gatsby 2.18.21 asks for its command line helper with `^2.8.26`, meaning "that version or any later 2.x". In 2020 that gave us a helper of about the same age. In 2026 it gave us 2.19.3, a much later one, and the two didn't work together.

npm has a file for this. `package-lock.json` records the exact version of every package, including the ones you never chose. Our project didn't have one. We never committed it.

One dependency made things worse. It was listed as `latest`, so it could change on any day, with no edit from us.

## How to check your own project

You can do this in an afternoon, and it's far cheaper than finding out during an emergency.

1. Look for a lockfile in the repository: `package-lock.json`, `yarn.lock` or `pnpm-lock.yaml`. If it's missing, create it today, while everything still works.
2. Install with `npm ci`. It uses the lockfile exactly, and stops if the lockfile and the package list disagree.
3. Write down the version of Node, in the repository, where tools can read it.
4. Copy the project to a clean machine and build it. The laptop where it has always worked proves very little.
5. Repeat that build on a schedule, even if nobody changes the code. A monthly run tells you when something outside has moved.

## Fewer parts, less upkeep

A lockfile buys time. It doesn't stop packages from getting old, and old ones collect security problems.

The larger saving comes from having less to maintain. The new version of this site lists 7 packages where the old one listed 72. Most of what we removed did something the browser or the framework now does by itself, such as resizing images, nesting styles and loading fonts.

Before adding a package, we ask who will update it in three years. If the answer is nobody, twenty lines of our own code are often the cheaper choice.

If you own a system that nobody dares to touch, a [cost and software review](/services/#cost-and-software-review) will tell you what it would take to make it safe to change. [Tell us what it runs on](/#contact).
