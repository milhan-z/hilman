# Hilman's personal notebook

The portfolio introduces a person who studies Informatics at ITS and explores
design, video, motion, photography, and code. Warmth comes from genuine stories
about people, collaboration, and ITS Global Engagement. Dark surfaces, yellow
accents, cream paper, and handwritten details support those stories.

## What changed

- Home is one scroll. The first screen says who he is, what he does and where the
  work is; scrolling lays one sheet each for design, code, film, people and
  writing on top of the other, and each leads to one place with more. After them
  a contents page lists the works and notes by name. (Until December 2026 Home
  was a stack of project sections.)
- About supports personal interests, a community story, a real portrait, and
  optional photo moments with captions and alternative text.
- Works uses the readable labels Design, Film & Photo, and Code. Project pages
  highlight the contribution, description, story chapters, and contact link.
- Mobile navigation supports Escape and returns focus to its trigger. Filters
  have larger touch targets; search fields use readable mobile text. Theme state
  stays consistent when resizing. Introductory content is visible before hydration.
- Studio edits the same resolved values visitors see, retains unrelated stored
  fields, and respects intentionally emptied personal fields. Contact text stays
  in the form after a failed send.
- The runtime was updated to Next.js 16 and React 19. Owner checks deny access
  when verification fails. See `UPGRADE-NEXT.md` for the migration details.

## Content integrity

No database records were deleted or rewritten for this improvement. Public reads
screen known demo stories, unchanged writing prompts, placeholder links, and
confirmed repeated test text. The same checks run when saving published content,
quick publishing, and bulk publishing; draft editing remains available.

The checks use content rather than a slug blacklist. Rewriting a demo into genuine
work keeps its URL usable. Adding a video to an otherwise unchanged seeded story
does not make that story publishable. These checks identify known placeholders;
they cannot prove authenticity or judge editorial quality.

`lib/profile.ts` contains defaults based on Hilman's brief. Exact old seed values
are replaced at read time; custom values and explicit empty strings/arrays remain.
Unverified seeded portraits, timeline claims, and social URLs are not shown.

## Make it yours in Studio

1. **Pages → Home:** the first screen (what you do, in about ten words), the
   sentence on the yellow page (words between *asterisks* get the red pen), and
   the sheets. A sheet has a short tab, a title, a few plain sentences, one link
   and its pictures, each with a description; its *look* decides how the pictures
   lie. Three to five sheets read well. A sheet without a title is left out, and
   the ruled one borrows the newest Journal entry by itself.
2. **Pages → About:** add a portrait, adjust the community story, and collect a few
   moments with people. Each moment accepts an image, title, caption, and alt text.
   Use the media library's Cloudinary assets or configured Cloudinary URLs.
3. **Projects:** choose a few real works across creative and technical interests.
   For each, describe why it existed, your exact role, a meaningful decision, the
   process, and the result. Use only outcomes you can substantiate. Replace every
   writing prompt before publishing.
   Pinned projects come first, on Works and in Home's contents page (which
   lists five, or every pinned one); within that, a lower sort order comes first. The cover and the excerpt
   should explain the work; the Role field provides “My part”. Blank details stay
   blank rather than inventing a client or result. **Details → Links** makes the
   buttons at the top of the project's page (live app, demo video, source code).
   Upload covers to the media library instead of pasting an address from GitHub:
   only pictures in the library are resized for the screen that asks.
4. **Journal:** add observations, behind-the-scenes notes, or experiments. Short
   genuine notes are welcome; there is no arbitrary minimum story length.
   Home's ruled sheet shows the first featured entry (or the newest), and the
   contents page up to four more titles.
5. **Settings:** enter verified social URLs. Publish a CV link only if an actual
   current file is available.

Suggested project chapters: **The starting point → My contribution → What I
tried → The result → What I learned**. Heading blocks automatically form the
project's chapter navigation. Use a real result even if it is modest; omit claims
that do not apply.

## Verification and release

Run `npm test`, `npm run typecheck`, and `npm run build`. The test suite covers
owner policy, seeded content with appended or rearranged blocks, rewritten work,
short genuine notes, preservation of custom data, explicit field clearing, and
public/editor round trips.

Browser checks cover desktop and small mobile layouts, both themes, the notebook
interaction, mobile menu focus, contact required fields, and unauthenticated
Studio redirects. Authenticated save/upload/delete flows require an owner session
and have not been exercised end-to-end in this change. No production deployment
was made. Set `NEXT_PUBLIC_SITE_URL` to the actual public origin before deploying.
