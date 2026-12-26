import { STORY_LOOK_CHOICES, STORY_LOOKS } from "@/lib/home-story";
import { LAB_PLAY } from "@/lib/lab";
import { PROFILE_VERSION } from "@/lib/profile-version";

/**
 * What each editable page actually contains.
 *
 * These schemas replace the "structured content (JSON)" textarea. Editing the
 * About page should not require remembering that `timeline` is an array of
 * `{ year, text }` — the form knows.
 */

export interface ListColumn {
  key: string;
  label: string;
  hint?: string;
  multiline?: boolean;
  placeholder?: string;
  /** A fixed set of answers. The first one is what a new row starts with. */
  options?: { value: string; label: string; hint?: string }[];
  /** One picture, chosen from the library. */
  media?: boolean;
  /** A list of pictures, kept as the lines lib/home-story.ts reads. */
  pictures?: boolean;
  /** With `pictures`: a short clip can be one of them, whatever the row's look. */
  clips?: boolean;
}

/** `group` starts a new part of the form, which folds under that name. */
export type FieldSpec = { group?: string } & (
  | { kind: "text"; key: string; label: string; hint?: string; placeholder?: string }
  | { kind: "longtext"; key: string; label: string; hint?: string; rows?: number }
  | { kind: "media"; key: string; label: string; hint?: string }
  | { kind: "url"; key: string; label: string; hint?: string; placeholder?: string }
  | { kind: "stringList"; key: string; label: string; hint?: string; itemLabel: string; multiline?: boolean }
  | {
      kind: "objectList";
      key: string;
      label: string;
      hint?: string;
      itemLabel: string;
      columns: ListColumn[];
      /** Rows fold away, each under the first of these that has a value. */
      foldUnder: string[];
      /** And these, in a quieter line under that name. */
      foldDetail?: string[];
      /** A row can be filled from one of his works (from-work.tsx). */
      fromWork?: boolean;
    }
);

export interface PageSchema {
  slug: string;
  title: string;
  /** Above the form: how the page is put together. */
  blurb: string;
  /** In the list of pages: what you find in it. */
  line: string;
  fields: FieldSpec[];
}

/**
 * The pages whose rows the database makes itself (ensure_core_pages). Any
 * other page here has no row until it is saved for the first time.
 */
export const CORE_PAGES = ["home", "about", "connect"];

export const PAGE_SCHEMAS: Record<string, PageSchema> = {
  home: {
    slug: "home",
    title: "Home",
    blurb: "One long scroll, from top to bottom. After the sheets Home lists your works and notes by itself.",
    line: "Your hello, the yellow page, the sheets, the footer",
    fields: [
      {
        group: "First screen",
        kind: "longtext",
        key: "headline",
        label: "What you do",
        hint: "The line under your name. About ten words: a stranger reads this one first. Words between *asterisks* open that kind of work: design, build or code, edit or film.",
        rows: 2,
      },
      {
        kind: "longtext",
        key: "intro",
        label: "Who you are",
        hint: "One line under that: what you study, and where. The line about what you are looking for is on Connect.",
        rows: 2,
      },
      { kind: "media", key: "portrait", label: "Another photo", hint: "Optional. Without one, Home uses your portrait from About." },
      { kind: "text", key: "portrait_alt", label: "Photo description", hint: "What is in that photo, for people who cannot see it." },
      {
        group: "The yellow page",
        kind: "longtext",
        key: "statement",
        label: "Your sentence",
        hint: "Put *asterisks* around a word and the red pen underlines it.",
        rows: 2,
      },
      { kind: "text", key: "statement_note", label: "Under it", hint: "What the sheets that follow are about." },
      {
        kind: "objectList",
        key: "facts",
        label: "So far",
        itemLabel: "Line",
        hint: "What somebody with one minute should know: a prize, something you led. Four is plenty.",
        foldUnder: ["text"],
        foldDetail: ["mark"],
        columns: [
          { key: "mark", label: "In front of it", placeholder: "1st, or 2026" },
          { key: "text", label: "What", placeholder: "Nufian Creative League 2024" },
          { key: "detail", label: "In a few words", placeholder: "graphic design, in a team of three", hint: "Say so when it was a team." },
          { key: "link", label: "Where it leads", placeholder: "/works/… or https://…" },
        ],
      },
      {
        group: "The sheets",
        kind: "objectList",
        key: "story",
        label: "Sheets",
        itemLabel: "Sheet",
        hint: "One thing about you per sheet, and one link further in. The first three with pictures are also the cards around your photo. Five is plenty: every extra sheet makes Home longer.",
        fromWork: true,
        foldUnder: ["tab", "title"],
        foldDetail: ["title"],
        columns: [
          { key: "tab", label: "Word on the tab", placeholder: "Design" },
          { key: "look", label: "What lies on it", options: STORY_LOOKS.map((value) => ({ value, ...STORY_LOOK_CHOICES[value] })) },
          { key: "title", label: "Title" },
          { key: "text", label: "The story", multiline: true, hint: "Two or three sentences. On a phone more than that pushes the picture off the sheet." },
          { key: "result", label: "One line worth its own row", placeholder: "A prize, a number, a date" },
          { key: "pictures", label: "Pictures", pictures: true },
          { key: "link", label: "Where the link goes", placeholder: "/works/… or https://…" },
          { key: "link_label", label: "Words on the link", placeholder: "Read the case study" },
        ],
      },
      { group: "The end of Home", kind: "text", key: "closing_heading", label: "Invitation" },
      { kind: "text", key: "closing_text", label: "Under it", hint: "What people can write to you about." },
      { group: "The footer, on every page", kind: "text", key: "note", label: "Personal note", hint: "One short line beside your name." },
      { kind: "text", key: "based", label: "Based in", hint: "Optional." },
    ],
  },

  about: {
    slug: "about",
    title: "About",
    blurb: "One sheet of cream paper, from top to bottom. What you leave empty is left out.",
    line: "Your card, your story, your experience, your moments",
    fields: [
      {
        group: "The card",
        kind: "text",
        key: "full_name",
        label: "Your full name",
        hint: "As it is on a form or a certificate, so that whoever holds yours can match it to this page.",
      },
      {
        kind: "longtext",
        key: "lede",
        label: "Introduction",
        hint: "A sentence or two on the card, under your name. No need to say your name again.",
        rows: 2,
      },
      {
        kind: "stringList",
        key: "interests",
        label: "Things you gravitate towards",
        itemLabel: "Interest",
        hint: "One handwritten line on the card. One on each line here, and short.",
      },
      {
        kind: "media",
        key: "portrait_cutout",
        label: "Portrait cut-out",
        hint: "A half-body photo of you with the background removed (a transparent PNG), about 4:5. Shown on the card's yellow block.",
      },
      { kind: "media", key: "portrait", label: "Portrait", hint: "Used on the yellow block when there is no cut-out." },
      { kind: "text", key: "portrait_alt", label: "Portrait description", hint: "Describe your photo for people using a screen reader." },
      { kind: "text", key: "portrait_caption", label: "Portrait caption", hint: "Optional. A few handwritten words under the photo." },
      {
        group: "Your story",
        kind: "stringList",
        key: "story",
        label: "Story",
        itemLabel: "Paragraph",
        multiline: true,
        hint: "On the sheet under the card. An empty line starts a new paragraph.",
      },
      {
        kind: "text",
        key: "personal_note",
        label: "Personal note",
        hint: "One short line in your own voice, written in red at the end of your story.",
      },
      {
        group: "Awards",
        kind: "objectList",
        key: "prizes",
        label: "Awards",
        itemLabel: "Award",
        hint: "The one you would mention first goes on top.",
        foldUnder: ["text"],
        foldDetail: ["rank"],
        columns: [
          { key: "rank", label: "Which place", placeholder: "1st" },
          { key: "text", label: "What for", placeholder: "Graphic design, Nufian Creative League 2024" },
          { key: "place", label: "What won it", placeholder: "With KidNesia, a children’s brand", hint: "Say so when it was a team." },
          { key: "link", label: "Where the link goes", placeholder: "/works/… or https://…" },
          { key: "link_label", label: "Words on the link", placeholder: "See KidNesia" },
        ],
      },
      {
        group: "Where your curiosity goes",
        kind: "stringList",
        key: "focus",
        label: "Focus areas",
        itemLabel: "Focus",
        hint: "What you actually want to be hired for. One on each line, three or four of them.",
      },
      {
        group: "Work experience",
        kind: "objectList",
        key: "timeline",
        label: "Work experience",
        itemLabel: "Role",
        hint: "Newest first.",
        foldUnder: ["text", "place"],
        foldDetail: ["place", "year"],
        columns: [
          { key: "year", label: "When", placeholder: "July 2023 – July 2024" },
          { key: "text", label: "Role", multiline: true },
          { key: "place", label: "Where", placeholder: "Organisation or place" },
          { key: "did", label: "What you did", multiline: true, hint: "One thing per line. Two or three are enough. Can stay empty." },
          { key: "link", label: "Where the link goes", placeholder: "/works/… or https://…" },
          { key: "link_label", label: "Words on the link", placeholder: "How it went" },
        ],
      },
      {
        group: "What you work with",
        kind: "stringList",
        key: "tools",
        label: "Tools",
        itemLabel: "Line",
        hint: "One line per field, like “Design: Figma, Illustrator”. Only what you would be happy to be asked about.",
      },
      { group: "The people around you", kind: "text", key: "community_heading", label: "Heading" },
      {
        kind: "longtext",
        key: "community_story",
        label: "About them",
        hint: "What working with others, or ITS Global Engagement, means to you.",
        rows: 5,
      },
      {
        group: "Moments",
        kind: "objectList",
        key: "moments",
        label: "Moments",
        itemLabel: "Moment",
        hint: "A small story from your life, with a photo or without one.",
        foldUnder: ["title", "caption"],
        foldDetail: ["caption"],
        columns: [
          { key: "title", label: "Moment title", placeholder: "A moment worth remembering" },
          { key: "image", label: "Photo", media: true },
          { key: "alt", label: "Image description", placeholder: "Describe what is in the photo" },
          { key: "caption", label: "The story", multiline: true },
        ],
      },
      { group: "Your CV", kind: "url", key: "cv_url", label: "Link to it", hint: "A public link. Without one, About has no CV button." },
    ],
  },

  connect: {
    slug: "connect",
    title: "Connect",
    blurb: "How people reach you, and what you're open to. LinkedIn and GitHub come from Settings, your CV from the About page.",
    line: "What you are open to, and how to write to you",
    fields: [
      { kind: "text", key: "email", label: "Your email, for everybody", hint: "Everybody can read it on the page, with a button to copy it. Leave it empty and there is only the postcard.", placeholder: "you@example.com" },
      { kind: "longtext", key: "lede", label: "Introduction", rows: 3 },
      {
        kind: "longtext",
        key: "availability",
        label: "Availability",
        hint: "What kind of work you're open to right now.",
        rows: 3,
      },
      { kind: "text", key: "note", label: "Handwritten note", hint: "A short aside in the margin." },
    ],
  },

  lab: {
    slug: "lab",
    title: "Lab",
    blurb: "What you want to make, and what people can already try. Ink Field, the Doodle Pad and the three drawings stay under your ideas by themselves.",
    line: "Your wild ideas",
    fields: [
      { kind: "longtext", key: "intro", label: "Introduction", hint: "One or two sentences beside the title.", rows: 3 },
      {
        kind: "objectList",
        key: "ideas",
        label: "Ideas",
        itemLabel: "Idea",
        hint: "A title is enough to start. An idea people can try goes to the top by itself.",
        foldUnder: ["title"],
        foldDetail: ["when"],
        columns: [
          { key: "title", label: "The idea", placeholder: "Somebody behind the wall" },
          { key: "when", label: "Since when", placeholder: "November 2026" },
          { key: "text", label: "What you want to make", multiline: true, hint: "What is it, and why does it not leave you alone? Two to four sentences. A new line starts a new paragraph." },
          { key: "play", label: "What people can try", hint: "The part you can play with is code. Once it is built, you pick it here.", options: [{ value: "", label: "Nothing yet, it is still an idea" }, ...Object.entries(LAB_PLAY).map(([value, { label }]) => ({ value, label }))] },
          { key: "pictures", label: "A picture or a short clip", pictures: true, clips: true, hint: "A sketch is fine. An idea people can try does not need one." },
          { key: "link", label: "Where the link goes", placeholder: "/works/… or https://…" },
          { key: "link_label", label: "Words on the link", placeholder: "What it became" },
        ],
      },
    ],
  },
};

/** Reads the stored value for a field, coercing legacy shapes into the form's shape. */
export function readField(data: Record<string, any>, field: FieldSpec): any {
  const raw = data?.[field.key];
  switch (field.kind) {
    case "stringList":
      return Array.isArray(raw) ? raw.map((v) => (typeof v === "string" ? v : String(v ?? ""))) : [];
    case "objectList":
      return Array.isArray(raw)
        ? raw.map((row) =>
            Object.fromEntries(
              (field as Extract<FieldSpec, { kind: "objectList" }>).columns.map((c) => [
                c.key,
                typeof row?.[c.key] === "string" ? row[c.key] : String(row?.[c.key] ?? ""),
              ])
            )
          )
        : [];
    default:
      return typeof raw === "string" ? raw : raw == null ? "" : String(raw);
  }
}

/**
 * Drop unused optional fields, but retain an intentional blank over a public
 * default. The version stamp says these values were seen and saved, so none
 * of them is mistaken for a forgotten default later (lib/profile.ts).
 */
export function cleanPageData(
  schema: PageSchema,
  form: Record<string, any>,
  existing: Record<string, any>,
  preserveEmptyFields: readonly string[] = []
): Record<string, any> {
  // Keys the schema doesn't manage are preserved untouched.
  const known = new Set(schema.fields.map((f) => f.key));
  const out: Record<string, any> = Object.fromEntries(
    Object.entries(existing ?? {}).filter(([k]) => !known.has(k))
  );
  const preserveEmpty = new Set(preserveEmptyFields);

  for (const field of schema.fields) {
    const value = form[field.key];
    if (field.kind === "stringList") {
      const list = (Array.isArray(value) ? value : []).map((v) => String(v ?? "").trim()).filter(Boolean);
      if (list.length || preserveEmpty.has(field.key)) out[field.key] = list;
      continue;
    }
    if (field.kind === "objectList") {
      const rows = (Array.isArray(value) ? value : [])
        .map((row) =>
          Object.fromEntries(Object.entries(row ?? {}).map(([k, v]) => [k, String(v ?? "").trim()]))
        )
        .filter((row) => Object.values(row).some(Boolean));
      if (rows.length || preserveEmpty.has(field.key)) out[field.key] = rows;
      continue;
    }
    const text = String(value ?? "").trim();
    if (text || preserveEmpty.has(field.key)) out[field.key] = text;
  }
  out.profile_version = PROFILE_VERSION;
  return out;
}
