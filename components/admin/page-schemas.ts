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

/** `group` starts a new part of the form: a heading above this field. */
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
      /** Long rows fold away, each under the first of these that has a value. */
      foldUnder?: string[];
    }
);

export interface PageSchema {
  slug: string;
  title: string;
  blurb: string;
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
    blurb: "One long scroll: your hello, a sentence, then the sheets below, one on top of the other. After them Home lists your works and notes by itself.",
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
        hint: "One line under that: what you study, where, and who you work with.",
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
        group: "The sheets",
        kind: "objectList",
        key: "story",
        label: "Sheets",
        itemLabel: "Sheet",
        hint: "One thing about you per sheet, and one link further in. Five is plenty: every extra sheet makes Home longer.",
        foldUnder: ["tab", "title"],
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
    blurb:
      "The whole page is a sheet of cream paper, styled after your old About Me page. Your photo is on a card clipped to it, with your introduction and the things you gravitate towards; your story is handwritten under it, ending on your note; where your curiosity goes and your work experience sit beside it. The people around you and your moments follow. Anything left empty is simply left out.",
    fields: [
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
        kind: "longtext",
        key: "lede",
        label: "Introduction",
        hint: "One sentence on the card, under “Hi, I’m Hilman.” No need to say your name again.",
        rows: 3,
      },
      {
        kind: "stringList",
        key: "interests",
        label: "Things you gravitate towards",
        itemLabel: "Interest",
        hint: "Listed in a box on the card. Short phrases work well.",
      },
      {
        kind: "stringList",
        key: "story",
        label: "Story",
        itemLabel: "Paragraph",
        multiline: true,
        hint: "Handwritten on the sheet under the card. One entry per paragraph.",
      },
      {
        kind: "text",
        key: "personal_note",
        label: "Personal note",
        hint: "One short line in your own voice, written in red at the end of your story.",
      },
      {
        kind: "stringList",
        key: "focus",
        label: "Focus areas",
        itemLabel: "Focus",
        hint: "What you actually want to be hired for, beside your story under “Where my curiosity goes”. Keep it to three or four.",
      },
      {
        kind: "objectList",
        key: "timeline",
        label: "Work experience",
        itemLabel: "Role",
        hint: "Newest first: when, your role, and where. Shown on the sheet as a timeline.",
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
        kind: "text",
        key: "community_heading",
        label: "People & community heading",
        hint: "Introduce the people and shared experiences that matter to you.",
      },
      {
        kind: "longtext",
        key: "community_story",
        label: "People & community story",
        hint: "Share what collaboration, organizations, or ITS Global Engagement mean to you. Keep it specific and true.",
        rows: 6,
      },
      {
        kind: "objectList",
        key: "moments",
        label: "Personal moments",
        itemLabel: "Moment",
        hint: "A photo and a small story from your life. Photos are optional; a moment can be words alone.",
        columns: [
          { key: "title", label: "Moment title", placeholder: "A moment worth remembering" },
          { key: "image", label: "Photo", media: true },
          { key: "alt", label: "Image description", placeholder: "Describe what is in the photo" },
          { key: "caption", label: "The story", multiline: true },
        ],
      },
      { kind: "url", key: "cv_url", label: "CV link", hint: "Optional. A public link to your CV." },
    ],
  },

  connect: {
    slug: "connect",
    title: "Connect",
    blurb: "How people reach you, and what you're open to.",
    fields: [
      { kind: "longtext", key: "lede", label: "Lede", rows: 3 },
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
    blurb: "The wild ones: what you want to make, and what people can already try. Ink Field, the Doodle Pad and the three drawings stay under your ideas by themselves.",
    fields: [
      { kind: "longtext", key: "intro", label: "Introduction", hint: "One or two sentences beside the title.", rows: 3 },
      {
        kind: "objectList",
        key: "ideas",
        label: "Ideas",
        itemLabel: "Idea",
        hint: "A title is enough to start. An idea people can try goes to the top by itself.",
        foldUnder: ["title"],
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
