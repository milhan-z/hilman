# When there is a lot in it

Tried on a local copy in December 2026 with 60 works and 62 journal entries over
three years (6,397 blocks). This is what changes by itself, and what to watch.

## What changes by itself

| Where | When | What happens |
|---|---|---|
| Works, "All" | a field has 12 works or more | its shelf shows the first 9 and a "See all 22" that opens the field; the order is the one from Studio |
| Works | 16 works | a search field appears |
| Works | a work has no card picture yet | its first letter on one of five colours, always the same one for that work |
| Journal | 7 entries | only the newest three still show how they begin |
| Journal | 11 entries | the newest 8 lie open, every year before them is one line that opens |
| Journal | 13 entries | a search field appears |
| Home | always | six works and four entries, whatever there is |

Everything stays in the HTML of the Journal's contents, so an old entry can be
reached and found by a search engine without a script.

`lib/works-places.ts` holds the shelf's numbers, `components/works-explorer.tsx`
and `components/journal/journal-contents.tsx` the others.

## What would have broken

Supabase answers with 1,000 rows at most and says nothing about the rest. The
lists read the blocks of everything published in one question. A work has about
25 blocks and an entry about 80, so at some 40 works, or 13 entries, the last
ones would have lost their final paragraphs without an error anywhere. `lib/content-blocks.ts` now asks for the count and
reads on until it has all of them. Read blocks through it, never directly.

## What to watch

- **Database traffic.** Every rebuild of a list reads all blocks (between 1.5 and
  2 MB at 60 works and 60 entries). With `revalidate = 60` and steady visitors that adds
  up. If the Supabase dashboard shows egress growing, give the lists their own
  view with only the columns a card needs, and keep the blocks for the pages.
- **Pictures.** Card pictures are 1,200 px wide at most. The browser asks for
  the size it shows, and only for what is near the screen.
