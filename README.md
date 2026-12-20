<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/deckhand-logo-on-dark.svg">
    <img src="assets/brand/deckhand-logo.svg" alt="Deckhand" width="280">
  </picture>
</p>

<p align="center"><b>Turn your notes into a Google Slides deck in a minute.</b><br>Deckhand runs inside Google Slides. Paste an outline, rough notes or a Google Doc, and get ordinary, fully editable slides in your deck's own theme, with speaker notes. Outlines need no AI key; rough notes use your own Claude or OpenAI key.</p>

<p align="center">
  <a href="https://amancollective.github.io/deckhand/app/"><b>Try the demo</b></a> ·
  <a href="#install-it">Install it</a> ·
  <a href="#writing-an-outline">Writing an outline</a>
</p>

![A slides editor with the Deckhand sidebar open: a photosynthesis outline turned into six slides, with the slide "What plants need" on screen, its speaker notes underneath, and the sidebar listing the slides to check before building.](docs/example.png)

## What it does

Writing the lesson, the pitch or the plan is the real work. Then the slides take the evening: dragging boxes, picking layouts, fixing fonts. Deckhand does the layout and leaves you an ordinary Google Slides deck.

- **Outlines, no AI needed.** Type titles and dashes, and Deckhand builds the slides exactly as written. No key, and nothing leaves Google.
- **Rough notes or a Google Doc.** Paste notes, a lesson plan or an essay, or link a Doc. Your own Claude or OpenAI key drafts the slides from that text only, and you check every slide before anything is built.
- **Your theme.** Slides use your deck's own layouts: title, points, section dividers, two columns and big quotes. Change the theme later and they follow.
- **Speaker notes.** What to say, under each slide.
- **Fully editable.** Every title and point is ordinary text in the deck. There's nothing to export and no pictures of text.
- **Your choice of place.** Add the slides to the end of the deck you're in, or make a new deck in your Drive.
- **Monthly limit.** Drafts stop at the number you set (100 to start with), so a mistake can't run up a bill.

[Try the demo](https://amancollective.github.io/deckhand/app/): the real sidebar beside a pretend deck, with a pretend AI. Nothing leaves the page.

## Install it

Deckhand is two files that you paste into a deck. It takes about three minutes, and you need nothing but a Google account.

1. Open the Google Slides deck you want to use (a new blank one is fine).
2. Choose **Extensions**, then **Apps Script**. A code editor opens in a new tab.
3. Click `Code.gs` on the left, delete what's there, and paste in everything from [src/Code.gs](src/Code.gs) (open it, then use the copy button).
4. Click **+** next to **Files**, choose **HTML**, and name it `Sidebar` (Apps Script adds `.html`). Delete what's there and paste in everything from [src/Sidebar.html](src/Sidebar.html).
5. Click the save icon. Go back to the deck and reload the page.
6. A **Deckhand** menu appears at the end of the menu bar. Choose **Open Deckhand**.

The first time, Google asks you to allow access. Deckhand asks to:

- **See and change your Slides decks**, to add slides to this deck or make a new one. It only touches the deck you're in, or the new deck it makes.
- **See your Google Docs**, only when you choose **Google Doc** and paste a link. It reads that Doc's text and never changes it.
- **Show a sidebar** and **connect to an outside service**, to talk to Claude or OpenAI when you draft from notes.

Because the script is yours and hasn't been through Google's review, Google may say it **hasn't verified this app**. That's expected for a script you pasted yourself: choose **Advanced**, then **Go to** your project, then **Allow**. On a school or work account, your Google admin may need to allow Apps Script first.

**Using it in other decks.** A pasted script belongs to the deck you pasted it into. Two easy ways to use it everywhere:

- Keep that deck as your **Deckhand deck**, and choose **In a new deck in your Drive** when you build. The new deck uses Google's standard theme.
- Or set that deck up with the theme you like, and use **File**, **Make a copy** for each new deck. The copy keeps the theme and Deckhand.

**With clasp.** If you use [clasp](https://github.com/google/clasp), push the `src` folder to a script bound to your deck. `src/appsscript.json` lists the four permissions above.

## Writing an outline

Choose **Outline** in the sidebar and type or paste something like this:

```text
Photosynthesis | Year 9 science
What plants need
- Light
- Water
  - up from the roots
- Carbon dioxide
Notes: Ask what would happen to a plant kept in a cupboard.
The experiment
Leaf vs. root
- Leaf
|
- Root
> Plants make food from sunlight -- our textbook
```

- **The first line** is the deck title. Put a subtitle after ` | `.
- **A line without a dash** starts a new slide with that title.
- **Lines starting with `-`, `*` or `1.`** are points on that slide. Indent a point for a sub-point.
- **A line with only `|`** splits a slide's points into two columns.
- **A line starting with `>`** is a quote on its own slide. Add who said it after ` -- `.
- **`Notes:`** adds speaker notes to the slide above.
- **A slide with no points** becomes a section divider.

Then choose **Show the slides**, check them, and choose **Build**.

## Drafting from notes with AI

Choose **Notes** or **Google Doc**, then open **Settings** and add a key:

- **Claude** (the default): get a key at [console.anthropic.com](https://console.anthropic.com). Deckhand uses `claude-opus-5-5` to start with; you can type another model name in Settings.
- **OpenAI**: get a key at [platform.openai.com](https://platform.openai.com) and type the model you want, such as `gpt-4o-mini`.

Each draft is one request, paid for by your key at that company's prices (check their sites). Deckhand sends the text of your notes or Doc and its instructions, and nothing else. The instructions tell the AI to use only what's in your notes: no made-up facts, numbers or quotes. It can still get things wrong, so check every slide before you build.

Choose how many slides you'd like, who the deck is for, and whether to write speaker notes. A long Doc can take up to a minute.

## Settings

Everything is set in the sidebar's **Settings**:

| Setting | What it does |
| --- | --- |
| AI to use | Claude or OpenAI, for drafting from notes. Outlines don't use it. |
| API key | Your key. It's saved in your own Apps Script storage for this script and never shown again, not even to the sidebar. **Remove it** deletes it. |
| Model | The model to ask. Claude starts with `claude-opus-5-5`; OpenAI needs one typed in. |
| Drafts each month | Deckhand stops drafting at this number (100 to start with). |

**Keep your key safe.** Anyone who can edit a deck can also edit its script, and so could change the code to read a key saved by someone who uses it. Save a key only in a deck that only you can edit.

## Making changes

```bash
npm test       # the outline reader, slide building and AI requests, against a pretend Google Slides and pretend AI
npm run sync   # copy the sidebar and code into the demo after you change them
```

The tests run `src/Code.gs` in Node with a pretend Google Slides, so they need nothing installed. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Want help?

Deckhand is made by **Aman Dudeja**. If you'd like it set up for your school or team, or a fractional CFO to look at the numbers behind your business, get in touch at **[amandudeja.com](https://amandudeja.com)**.

## Licence

Deckhand is released under the [MIT licence](LICENSE). You can use it, copy it into your own decks, change it and share it, for free. We chose MIT because Deckhand is meant to be pasted into people's own decks, and a short, permissive licence keeps that simple for teachers, schools and teams.

The fonts on the website are under the SIL Open Font Licence (see [site/fonts](site/fonts/README.md)). The lesson in the demo is made up. Google Slides, Google Docs, Claude and OpenAI are trademarks of their owners, and Deckhand isn't connected with them. The Deckhand name and logo identify this project; see [docs/brand.md](docs/brand.md) for how to use them.

## Contributing

Bug reports, ideas and fixes are welcome, especially from teachers making decks every week. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
