---
title: 'Why an old website stops building, and how a lockfile helps'
date: '2025-06-17'
updated: '2026-12-22'
description: 'Nobody touched the code, so why won’t it build? How packages change underneath a project, why pinned versions aren’t enough, and how to keep it buildable.'
tags: ['maintenance', 'npm', 'web development']
---

_Looking back at 2020._

A website can stop building without anyone touching it. The live pages keep working, so nobody notices until the day you need to change a phone number in a hurry.

It's a risk for anyone who owns software that "just works" and hasn't been touched for a while. The company website we built with Gatsby and last changed in March 2020 has every ingredient, so we'll use it as the example.

## What changes when you change nothing

A modern website is put together from packages that other people write. Building it means downloading them again, and two things move while your code stands still.

The first is Node, the program that runs JavaScript tools. Some packages compile themselves against its internals. sharp, a popular image library, was one of them in 2020. A version from then expects a Node from then.

The second is the packages themselves. Their authors keep publishing, and your project may ask for "the latest that fits" without you knowing.

## Pinned versions aren't enough

Our project listed 72 packages, and 68 of them had an exact version. Gatsby was fixed at 2.18.21. That looks careful.

But those packages bring in many more of their own, and their versions weren't fixed anywhere. Gatsby 2.18.21 asks for its command line helper with `^2.8.26`, meaning "that version or any later 2.x". On the day we chose it, that gave us a helper of about the same age. Install the project years later and you get a much later one, which nobody has tried with your version of Gatsby.

npm has a file for this. `package-lock.json` records the exact version of every package, including the ones you never chose. Our project didn't have one. We never committed it.

One dependency made things worse. It was listed as `latest`, so it could change on any day, with no edit from us.

Added later: [what happened when we built it again](/test-results/#building-our-2020-website-again).

## How to check your own project

You can do this in an afternoon, and it's far cheaper than finding out during an emergency.

1. Look for a lockfile in the repository: `package-lock.json`, `yarn.lock` or `pnpm-lock.yaml`. If it's missing, create it today, while everything still works.
2. Install with `npm ci`. It uses the lockfile exactly, and stops if the lockfile and the package list disagree.
3. Write down the version of Node, in the repository, where tools can read it.
4. Copy the project to a clean machine and build it. The laptop where it has always worked proves very little.
5. Repeat that build on a schedule, even if nobody changes the code. A monthly run tells you when something outside has moved.

## Fewer parts, less upkeep

A lockfile buys time. It doesn't stop packages from getting old, and old ones collect security problems.

The larger saving comes from having less to maintain. Go through the list and ask what each package does for you. Many do something that browsers or frameworks have since learned to do by themselves, such as resizing images, nesting styles and loading fonts.

Before adding a package, we ask who will update it in three years. If the answer is nobody, twenty lines of our own code are often the cheaper choice.

If you own a system that nobody dares to touch, a [cost and software review](/services/#cost-and-software-review) will tell you what it would take to make it safe to change. [Tell us what it runs on](/#contact).
