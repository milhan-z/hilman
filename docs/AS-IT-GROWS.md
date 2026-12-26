# When there is a lot in it

Tried on a local copy in December 2026 with 70 works and 62 journal entries over
three years. This is what changes by itself, and what to watch.

## What changes by itself

| Where | When | What happens |
|---|---|---|
| Works, "All" | a field has 12 works or more | its shelf shows the first 9 and a "See all 22" that opens the field; the order is the one from Studio |
| Works on a phone | a field has 7 works or more | five of them and a "See all", so that all three fields stay within a thumb or two |
| Works | 16 works | a search field appears, behind a glass on a phone and a tablet |
| Works | a work has no card picture yet | its first letter on one of five colours, always the same one for that work |
| Journal | entries from two years | every year gets its number above it |
| Journal | 13 entries | a line to search on appears |
| Journal | 23 entries | the newest 20 lie open, every year before them is one line that opens |
| Home | always | six works in the list at the end, and on the Journal's sheet the newest entry with three more under it |

Everything stays in the HTML of the Journal's list, so an old entry can be
reached and found by a search engine without a script. With 62 entries that page
was three phone screens long, with 70 works Works was as long as with 20.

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
