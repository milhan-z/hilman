# Hilman's personal notebook

The portfolio introduces a person who studies Informatics at ITS and works in
design, video, motion, photography and code. He sends it with everything he
applies for, so a stranger with one minute has to know who he is, what he does
and what he is looking for, and one with ten minutes has to find a good story.

How to change what is on it is in [PANDUAN.md](PANDUAN.md), in Indonesian.

## What it is made of

- **Home** is one scroll. The first screen says who he is, what he does, what he
  is looking for and what else is here. Then one sheet each for design, code,
  film, people and writing, laid on top of the other, each with one way further
  in. At the end a list of works, and the Journal, About and the Lab.
- **Works** has three fields: Code, Film & Photo, and Design. A card shows one
  thing up close. Designs show themselves; everything else does without words.
- **Journal** is a ruled list in his notebook, and an entry is read page by page.
- **Lab** is for wild ideas somebody else can try. Not for leftovers.
- **About** is his card, his story and his experience. **Connect** is a postcard.

## On one screen

Hilman wants to see many things at a time and know what is here, above all on a
phone, and no large type. The sizes every page uses are steps in
`app/globals.css`, with their own, closer set under 640 px, and
`tests/phone-density.test.ts` holds what has to fit: five works, the whole
Journal, a 404. On a laptop the text he reads stays at 20 px, because 18 was too
small for him there.

## How it speaks

English, first person, plain, a little chatty. Things in the order they
happened, what went wrong included. No dashes between clauses, no slogans, no
line at the end that explains what the story meant. A fact, a number or a
feeling only when it comes from him or from the work itself, and whose part was
whose is always said.

## Content integrity

Public reads screen known demo stories, unchanged writing prompts, placeholder
links, and confirmed repeated test text. The same checks run when saving
published content, quick publishing, and bulk publishing; draft editing remains
available.

The checks use content rather than a slug blacklist. Rewriting a demo into genuine
work keeps its URL usable. Adding a video to an otherwise unchanged seeded story
does not make that story publishable. These checks identify known placeholders;
they cannot prove authenticity or judge editorial quality.

`lib/profile.ts` contains defaults based on Hilman's own words. Exact old seed
values are replaced at read time; custom values and explicit empty strings and
arrays remain. Unverified seeded portraits, timeline claims, and social URLs are
not shown.
