# Contributing to Deckhand

Thanks for helping. Deckhand runs inside people's own Google Slides, often a teacher's at 10pm. Changes that keep the result an ordinary, editable deck in their own theme are the easiest to accept.

## Before you start

- **Bugs:** open an issue with the "Something's broken" form. Say what you did, what you expected and what you saw.
- **Ideas:** open an issue with the "Idea" form before writing code, so we can agree on the shape first.
- **Small fixes** (typos, docs, a clear bug) can go straight to a pull request.

## Working on the code

You need [Node.js](https://nodejs.org) 22 or newer. There's nothing to install from npm: the tests use only what comes with Node, and Deckhand itself runs on Google's servers.

```bash
npm test        # run the tests (they use a pretend Google Slides and pretend AI)
npm run sync    # copy the sidebar into the demo after you change it
```

How it fits together:

| Path | What it does |
| --- | --- |
| `src/Code.gs` | Everything that runs in Google Slides: the menu, settings, reading outlines, asking the AI and building slides. |
| `src/Sidebar.html` | The sidebar you see in Google Slides. |
| `src/appsscript.json` | The Apps Script settings, for people who install with clasp. |
| `site/app/` | The demo: the same sidebar beside a pretend deck. |
| `test/` | Tests that run the code against a pretend Google Slides, with Node's built-in test runner. |

## Guidelines

- **An ordinary deck.** Slides use the deck's own layouts and theme, and every box stays editable. No pictures of text.
- **Outlines need no AI.** Anything that can work from a plain outline should.
- **Your keys, your limit.** AI calls use the owner's key and stop at the monthly limit. The key never reaches the sidebar.
- **Two files to paste.** Keep Deckhand installable by copying `Code.gs` and `Sidebar.html`.
- **Plain language.** Messages and docs are read by people who aren't developers. Say what to do, not what went wrong inside.
- Add or update tests with your change, and run `npm test` before opening a pull request.

## Pull requests

Keep each one to a single change, describe what someone would see before and after, and add a screenshot for anything visual.

By contributing, you agree that your contribution is licensed under the [MIT licence](LICENSE).

## Be kind

Assume good intent, keep feedback about the work, and help newcomers. Harassment of any kind isn't welcome here.
