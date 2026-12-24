import { mockPages } from "./mock";
import { PROFILE_VERSION } from "./profile-version";

/** Personal copy is based on Hilman's own brief. No invented clients, dates or outcomes. */
export const PROFILE_DEFAULTS: Record<string, Record<string, any>> = {
  home: {
    // Words between asterisks lead to that kind of work (lib/works-fields.ts).
    headline: "I *design interfaces*, *build them*, and *edit videos*.",
    intro: "I study Informatics at ITS in Surabaya, and I’m on the media team of ITS Global Engagement.",
    note: "Made of ideas, experiments & people.",
    // The sentence on the yellow page. Words between asterisks get the pen.
    // The three words are the three sheets that follow it.
    statement: "An idea might become an *invitation*, an *app* or a *film*.",
    statement_note: "Here is one of each, then the people and the notes in between.",
    // The pages laid on top of each other as you scroll (lib/home-story.ts).
    // Every fact here is Hilman's own: his projects, his case study, his roles.
    story: [
      {
        tab: "Design",
        look: "fan",
        title: "A farewell you could play.",
        text: "See You Soon is the farewell party for international students at ITS. For Fall 2026 I made the invitation feel like a life-sim game, with the rundown, the venue and the RSVP inside.",
        result: "",
        link: "https://sys-fall-2026.vercel.app",
        link_label: "Open the invitation",
        pictures: [
          "/story/see-you-soon-farewell.webp | The See You Soon invitation: five animated friends waving goodbye above an Open invitation button",
          "/story/see-you-soon-oweek.webp | Its loading screen, a flashback to orientation week",
          "/story/see-you-soon-global-night.webp | Another flashback, to Global Night",
        ].join("\n"),
      },
      {
        tab: "Build",
        look: "screen",
        title: "Where is this batch right now?",
        text: "A maker of essential oils brought that question to CyberHack 2026. Our team answered with BatchNexus. I redesigned the interface, then built the access rules so six roles each see what their job needs.",
        result: "3rd place and Most Enterprise-Ready Solution",
        link: "/works/batchnexus",
        link_label: "Read the case study",
        pictures: [
          "/story/batchnexus.webp | BatchNexus dashboard with today's shipments, a cold-chain alert and a throughput chart",
          "/story/cyberhack-2026.webp | Two teammates on stage at CyberHack 2026 holding the prize boards for 3rd Place and Most Enterprise-Ready Solution",
        ].join("\n"),
      },
      {
        tab: "Film",
        look: "film",
        title: "One last walk through the office.",
        text: "For our volunteers’ farewell I scanned our office with my phone and turned it into a cloud of points. The camera walks out backwards, and at the front door the points become the real room again.",
        result: "",
        link: "/works/farewell-season-16",
        link_label: "See how it was made",
        pictures: [
          "/works/farewell-season-16/room.mp4 | The camera moves backwards through an office made of points and glowing bubbles, until the points turn into the real front office",
          "/works/farewell-season-16/room-poster.webp",
          // The same steps cut upright, for phones.
          "/works/farewell-season-16/room-tall.mp4",
          "/works/farewell-season-16/room-tall-poster.webp",
        ].join("\n"),
      },
      {
        tab: "Share",
        look: "stamps",
        title: "The people are part of the story, too.",
        text: "Since February I have been on the media team of ITS Global Engagement, and this fall I am a buddy for international students, too. Those connections matter to me just as much as the things we make.",
        result: "three stamps from FS², our student booth event",
        link: "/about#people",
        link_label: "More about me",
        pictures: [
          "/story/stamp-korea.webp | Red stamp of a Korean pavilion",
          "/story/stamp-taiwan.webp | Red stamp of Taipei 101",
          "/story/stamp-germany.webp | Red stamp of a Hanseatic town in Germany",
        ].join("\n"),
      },
      // Blank on purpose: it borrows the newest Journal entry's words.
      { tab: "Write", look: "note", title: "", text: "", result: "", link: "", link_label: "", pictures: "" },
    ],
    closing_heading: "Let’s make something together.",
    closing_text: "A project, an internship, or just a good conversation.",
  },
  about: {
    // The card of the old About Me page: the studio portrait from the waist
    // up, background removed, a paper edge around it, on a yellow block
    // (Cloudinary; the full-length cut-out is hilman/about-portrait-sticker).
    portrait_cutout: "hilman/about-portrait-card",
    portrait_alt: "Hilman from the waist up, in a white shirt, looking at the camera.",
    // On the card, under "Hi, I’m Hilman.": it carries on from the greeting
    // instead of saying the name again.
    lede: "An Informatics student at ITS, with a soft spot for the creative side of things.",
    interests: ["Design", "Film & photo", "Motion", "Code", "Meeting people"],
    // Handwritten on the sheet, under the card.
    story: [
      "My days move between graphic design, video editing, motion, photography, and code. I like exploring how they can work together: an idea might become an image, a moving story, or something you can actually interact with.",
      "This notebook brings those parts of me together. The things I make, the thinking behind them, and the little discoveries I want to keep.",
    ],
    // In red at the end of the story, just above the people section — whose
    // kicker therefore no longer says the same thing.
    personal_note: "The people are part of the story, too.",
    // Hilman's own, from his old About Me page.
    timeline: [
      { year: "February 2026 – now", text: "Media & Information volunteer", place: "ITS Global Engagement" },
      { year: "2026", text: "Vice Coordinator, CommTECH", place: "ITS Global Engagement" },
      { year: "July 2023 – July 2024", text: "Coordinator of Daarul Rahman III Media", place: "PonPes Daarul Rahman III Depok" },
      { year: "July 2023 – July 2024", text: "Islamic Religious Education Teacher", place: "PonPes Daarul Rahman III Depok" },
      { year: "June 2021 – June 2023", text: "Graphic Design and Editing", place: "Daarul Rahman III Media" },
    ],
    focus: ["Graphic design & visual communication", "Video editing & motion", "Photography & storytelling", "Web & creative coding"],
    community_heading: "Good things happen together.",
    community_story: "Through organisations and ITS Global Engagement, I get to meet people, collaborate, and share experiences. Those connections matter to me just as much as the things we make.",
  },
  connect: {
    lede: "Have an idea in mind, a role that sounds like me, or something you’d love to make together? I’d like to hear about it.",
    availability: "Let’s talk about creative projects, tech, and collaborations, or simply get to know each other.",
    note: "A small hello is a good place to start.",
  },
};

/**
 * Defaults this file used to have.
 *
 * Studio's page form writes every field it shows, so opening a page and
 * pressing Save once was enough to store that day's defaults as if they had
 * been typed. Improving a default here would then change nothing on the site.
 * A stored value that is word for word one of these was never a decision, and
 * gives way to the current default.
 *
 * Only until the page is next saved: a save stamps the page with
 * PROFILE_VERSION (lib/profile-version.ts), and from then on whatever is
 * stored is what Hilman chose, one of these lines included.
 */
const RETIRED_DEFAULTS: Record<string, Record<string, unknown[]>> = {
  home: {
    headline: ["A curious mind.\nA little bit of everything.", "I design interfaces, build them, and edit videos."],
    statement: ["My days move between *design*, *code* and *video*."],
    statement_note: ["Here is one page of each, then the people and the notes in between."],
    intro: ["Informatics student at ITS in Surabaya.", "Hi, I’m Hilman. I study Informatics at ITS and explore ideas through design, film, photography, motion, and code. This is my little corner of the internet — come have a look around."],
  },
  about: {
    timeline: [[
      { year: "July 2023 – July 2024", text: "Coordinator of Daarul Rahman III Media", place: "PonPes Daarul Rahman III Depok" },
      { year: "July 2023 – July 2024", text: "Islamic Religious Education Teacher", place: "PonPes Daarul Rahman III Depok" },
      { year: "June 2021 – June 2023", text: "Graphic Design and Editing", place: "Daarul Rahman III Media" },
    ]],
    story: [[
      "My days move between graphic design, video editing, motion, photography, and code. I like exploring how they can work together — an idea might become an image, a moving story, or something you can actually interact with.",
      "This notebook brings those parts of me together. The things I make, the thinking behind them, and the little discoveries I want to keep.",
    ]],
  },
  connect: {
    availability: ["Let’s talk about creative projects, tech, and collaborations — or simply get to know each other."],
  },
};

/** JSONB can reorder object keys; content equality must not depend on their order. */
function sameContent(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length
      && left.every((item, index) => sameContent(item, right[index]));
  }
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const keys = Object.keys(leftRecord);
  return keys.length === Object.keys(rightRecord).length
    && keys.every((key) => Object.prototype.hasOwnProperty.call(rightRecord, key)
      && sameContent(leftRecord[key], rightRecord[key]));
}

/** Replace only unchanged seed fields. Custom CMS content always takes precedence.
 * No database writes: the original content remains available in Studio.
 */
export function resolveProfileData(slug: string, data: Record<string, any> = {}): Record<string, any> {
  const defaults = PROFILE_DEFAULTS[slug];
  if (!defaults) return data;
  const seed = mockPages.find((page) => page.slug === slug)?.data ?? {};
  const retired = data.profile_version >= PROFILE_VERSION ? {} : RETIRED_DEFAULTS[slug] ?? {};
  const result = { ...defaults };
  for (const [key, value] of Object.entries(data)) {
    if (key in seed && sameContent(value, seed[key])) continue;
    if (retired[key]?.some((old) => sameContent(value, old))) continue;
    result[key] = value;
  }
  return result;
}
