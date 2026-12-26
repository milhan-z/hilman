import { mockPages } from "./mock";
import { PROFILE_VERSION } from "./profile-version";

/** Personal copy is based on Hilman's own brief. No invented clients, dates or outcomes. */
export const PROFILE_DEFAULTS: Record<string, Record<string, any>> = {
  home: {
    // Words between asterisks lead to that kind of work (lib/works-fields.ts).
    headline: "I *design interfaces*, *build them*, and *edit videos*.",
    intro: "I study Informatics at ITS, a technical university in Surabaya, Indonesia.",
    note: "Made of ideas, experiments & people.",
    // The sentence on the yellow page. Words between asterisks get the pen.
    // The three words are the three sheets that follow it.
    statement: "I like making things. Sometimes it’s a *logo*, sometimes an *invitation*, sometimes a *film*.",
    statement_note: "Here’s a bit of each. The people come right after.",
    // Beside it, for somebody with one minute: what can be checked.
    facts: [
      { mark: "1st", text: "Nufian Creative League 2024", detail: "graphic design, in a team of three", link: "/works/kidnesia" },
      { mark: "3rd", text: "CyberHack 2026", detail: "a web app for a factory, as a team", link: "/works/batchnexus" },
      { mark: "100+", text: "People used my FS² Digital Passport", detail: "I made it in four days", link: "/works/fs2-digital-passport" },
      { mark: "2026", text: "Vice Coordinator of CommTECH", detail: "programs for international students", link: "/about#about-experience" },
      { mark: "2026", text: "Media, ITS Global Engagement", detail: "the international side of my university", link: "/about#about-experience" },
    ],
    // The pages laid on top of each other as you scroll (lib/home-story.ts).
    // Every fact here is Hilman's own: his projects, his case study, his roles.
    story: [
      {
        tab: "Design",
        look: "wall",
        title: "From a price tag to a whole program.",
        text: "KidNesia is a children’s brand that three of us made up, and I did the lettering and the colours. CommTECH is a real program at my university. My design is on its slides, its posts and its certificates.",
        result: "",
        link: "/works?stream=design",
        link_label: "See all my designs",
        // Six things, not one letter: the first is large, and each leads to its work.
        pictures: [
          "/works/kidnesia/tags.webp | Two KidNesia price tags on yellow, one blue and one red, each with the logo, the size and the price",
          "/works/commtech/cover.webp | The opening slide of a CommTECH program: its logo on a pale landscape, framed by batik in navy, magenta, cyan and yellow",
          "/works/kidnesia/sign.webp | The KidNesia logo on a shop sign, with its shapes hanging in the window",
          "/works/urbncuts/cover.webp | The website of a barbershop on a laptop, in heavy black letters on orange",
          "/works/commtech/card.webp | The batik of CommTECH up close: flowers, leaves and gems on navy",
          "/works/paypalz/cover.webp | Three phone screens of Paypalz, an app that remembers who owes whom",
        ].join("\n"),
      },
      {
        tab: "Build",
        look: "fan",
        title: "A farewell you could play.",
        text: "See You Soon was our goodbye to the international students of Fall 2026. I turned its invitation into a little life-sim game, with the schedule, the venue and the RSVP inside.",
        result: "",
        link: "/works/see-you-soon",
        link_label: "See how it plays",
        pictures: [
          "/story/see-you-soon-farewell.webp | The See You Soon invitation: five animated friends waving goodbye above an Open invitation button",
          "/story/see-you-soon-oweek.webp | Its loading screen, a flashback to orientation week",
          "/story/see-you-soon-global-night.webp | Another flashback, to Global Night",
        ].join("\n"),
      },
      {
        tab: "Film",
        look: "film",
        title: "One last walk through the office.",
        text: "For our volunteer farewell I scanned our office with my phone and turned it into a cloud of points. You walk out of it backwards, past a year of our photos, until the room is real again.",
        result: "",
        link: "/works/bundle-of-joy",
        link_label: "Read the story",
        pictures: [
          "/works/bundle-of-joy/room.mp4 | The camera moves backwards through an office made of points and glowing bubbles, until the points turn into the real front office",
          "/works/bundle-of-joy/room-poster.webp",
          // The same steps cut upright, for phones.
          "/works/bundle-of-joy/room-tall.mp4",
          "/works/bundle-of-joy/room-tall-poster.webp",
          // For the card beside his portrait, where that room is a riddle.
          "/works/bundle-of-joy/card.webp",
        ].join("\n"),
      },
      {
        tab: "Share",
        look: "stamps",
        title: "The people are part of the story, too.",
        text: "As a volunteer at ITS Global Engagement I met a lot of people, and in the fall of 2026 I was a buddy for international students, too. Those connections matter to me just as much as the things we made.",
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
    // As it is on a form: whoever holds his application can match the two.
    full_name: "Muhammad Hilman Azhar",
    // On the card, under "Hi, I’m Hilman.": it carries on from the greeting
    // instead of saying the name again.
    // The university by its whole name, once: abroad nobody knows the letters.
    // And since when, not which year he is in: that would be wrong by August.
    lede: "A bachelor’s student in Informatics since 2024, at Institut Teknologi Sepuluh Nopember (ITS) in Surabaya, Indonesia. With a soft spot for the creative side of things.",
    interests: ["Design", "Film & photo", "Motion", "Code", "Meeting people"],
    // Handwritten on the sheet, under the card. In short what his first
    // Journal entry tells at length: media came first, code came later, and
    // he does not have to choose.
    story: [
      "I was making posters and videos long before I wrote any code. At my boarding school I worked in the media team, and later I ran it. When I started Informatics at ITS in 2024, I had basically no programming experience.",
      "But that older part of me never disappeared. The two just started mixing. An invitation became a small game, and our office became a film.",
      "So am I a designer or a programmer? I don’t think I have to choose. This notebook is for everything in between.",
    ],
    // In red at the end of the story, just above the people section — whose
    // kicker therefore no longer says the same thing.
    personal_note: "The people are part of the story, too.",
    // Both with a team, as the works they lead to say.
    prizes: [
      { rank: "1st", text: "Graphic design, Nufian Creative League 2024", place: "With KidNesia, a children’s brand that three of us made up.", link: "/works/kidnesia", link_label: "See KidNesia" },
      { rank: "3rd", text: "CyberHack 2026", place: "With BatchNexus, which was also named Most Enterprise-Ready Solution.", link: "/works/batchnexus", link_label: "Read about BatchNexus" },
    ],
    // What he did at ITS Global Engagement is from his own monthly reports;
    // the roles before it are from his old About Me page.
    timeline: [
      {
        year: "February 2026 – December 2026",
        text: "Media & Information volunteer",
        place: "ITS Global Engagement",
        did: [
          "After movies for four of our programs, live reports, photos and print.",
          "The volunteer profile video, and the three films of our farewell.",
          "Small websites for our events: an invitation, a digital passport and a puzzle race.",
          "In December, a class on after movies for the next volunteers.",
        ].join("\n"),
        link: "/works?stream=film",
        link_label: "See the films",
      },
      {
        year: "2026",
        text: "Vice Coordinator, CommTECH",
        place: "ITS Global Engagement",
        did: [
          "Two short programs for international students, twelve days each.",
          "I planned the days and the visits, designed the print, and led two of the visits and a closing ceremony.",
          "On the last day of the first one I also finished its after movie.",
        ].join("\n"),
        link: "https://youtu.be/_hi5oG1QzWQ",
        link_label: "Watch the after movie",
      },
      { year: "July 2023 – July 2024", text: "Coordinator of Daarul Rahman III Media", place: "Daarul Rahman III, an Islamic boarding school in Depok" },
      { year: "July 2023 – July 2024", text: "Islamic Religious Education Teacher", place: "Daarul Rahman III, Depok" },
      { year: "June 2021 – June 2023", text: "Graphic Design and Editing", place: "Daarul Rahman III Media" },
    ],
    // Only what the works on the site were made with.
    tools: [
      "Code: Next.js, React, TypeScript, Tailwind CSS, Laravel, MySQL, Supabase",
      "Design: Figma, Illustrator, Photoshop",
      "Film: Premiere Pro, After Effects, Blender",
    ],
    focus: ["Graphic design & visual communication", "Video editing & motion", "Photography & storytelling", "Web & creative coding"],
    community_heading: "I didn’t make most of this alone.",
    community_story: "There was almost always a teammate, a committee or a whole volunteer season behind it. And I enjoy collecting those stories. The ones I’ve written down so far are in the Journal.",
  },
  connect: {
    lede: "Have an idea in mind, a role that sounds like me, or something you’d love to make together? I’d like to hear about it.",
    availability: "I’m free right now, and looking for an internship, remote work or a small project, in web, design or video.",
    note: "English or Indonesian, both work.",
  },
  lab: {
    intro: "Wild ideas I want to make. When a first version works, you can try it right here. If it gives you one of your own, even better.",
    ideas: [
      {
        title: "Somebody behind the wall",
        when: "November 2026",
        play: "wall",
        text: "For Global Night I set up a projection as decoration. What I had in mind was people pushing through a wall from behind. A video can show that, but it never notices who is standing in front of it.\nThis is the first version of a wall that does. Touch it and a hand meets yours. Hold still and a face comes to look. Knock, and it knocks back as often as you did.",
        pictures: "",
        link: "",
        link_label: "",
      },
      {
        title: "Notes that write themselves",
        when: "October 2026",
        play: "",
        text: "I often have to judge a speaker or sum up a meeting. So I want an app that listens, and shows the words while they are still being said.\nWhichever device starts is the microphone. Put the phone on the table, and the laptop reads along. At the end you pick what you need: a summary, the minutes, or a score for the speaker.",
        pictures: "",
        link: "",
        link_label: "",
      },
    ],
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
    statement: ["My days move between *design*, *code* and *video*.", "An idea might become an *invitation*, an *app* or a *film*.", "I like making things. Sometimes it’s an *invitation*, sometimes an *app*, sometimes a *film*."],
    statement_note: ["Here is one page of each, then the people and the notes in between.", "Here is one of each, then the people and the notes in between."],
    story: [[
      { tab: "Design", look: "fan", title: "A farewell you could play.", text: "See You Soon is the farewell party for international students at ITS. For Fall 2026 I made the invitation feel like a life-sim game, with the rundown, the venue and the RSVP inside.", result: "", link: "https://sys-fall-2026.vercel.app", link_label: "Open the invitation", pictures: "/story/see-you-soon-farewell.webp | The See You Soon invitation: five animated friends waving goodbye above an Open invitation button\n/story/see-you-soon-oweek.webp | Its loading screen, a flashback to orientation week\n/story/see-you-soon-global-night.webp | Another flashback, to Global Night" },
      { tab: "Build", look: "screen", title: "Where is this batch right now?", text: "A maker of essential oils brought that question to CyberHack 2026. Our team answered with BatchNexus. I redesigned the interface, then built the access rules so six roles each see what their job needs.", result: "3rd place and Most Enterprise-Ready Solution", link: "/works/batchnexus", link_label: "Read the case study", pictures: "/story/batchnexus.webp | BatchNexus dashboard with today's shipments, a cold-chain alert and a throughput chart\n/story/cyberhack-2026.webp | Two teammates on stage at CyberHack 2026 holding the prize boards for 3rd Place and Most Enterprise-Ready Solution" },
      { tab: "Film", look: "film", title: "One last walk through the office.", text: "For our volunteers’ farewell I scanned our office with my phone and turned it into a cloud of points. The camera walks out backwards, and at the front door the points become the real room again.", result: "", link: "/works/bundle-of-joy", link_label: "See how it was made", pictures: "/works/bundle-of-joy/room.mp4 | The camera moves backwards through an office made of points and glowing bubbles, until the points turn into the real front office\n/works/bundle-of-joy/room-poster.webp\n/works/bundle-of-joy/room-tall.mp4\n/works/bundle-of-joy/room-tall-poster.webp" },
      { tab: "Share", look: "stamps", title: "The people are part of the story, too.", text: "Since February I have been on the media team of ITS Global Engagement, and this fall I am a buddy for international students, too. Those connections matter to me just as much as the things we make.", result: "three stamps from FS², our student booth event", link: "/about#people", link_label: "More about me", pictures: "/story/stamp-korea.webp | Red stamp of a Korean pavilion\n/story/stamp-taiwan.webp | Red stamp of Taipei 101\n/story/stamp-germany.webp | Red stamp of a Hanseatic town in Germany" },
      { tab: "Write", look: "note", title: "", text: "", result: "", link: "", link_label: "", pictures: "" },
    ], [
      { tab: "Design", look: "fan", title: "A farewell you could play.", text: "See You Soon was our goodbye to the international students of Fall 2026. I turned its invitation into a little life-sim game, with the rundown, the venue and the RSVP inside.", result: "", link: "https://sys-fall-2026.vercel.app", link_label: "Open the invitation", pictures: "/story/see-you-soon-farewell.webp | The See You Soon invitation: five animated friends waving goodbye above an Open invitation button\n/story/see-you-soon-oweek.webp | Its loading screen, a flashback to orientation week\n/story/see-you-soon-global-night.webp | Another flashback, to Global Night" },
      { tab: "Build", look: "screen", title: "Where is this batch right now?", text: "A maker of essential oils brought that question to CyberHack 2026. Our answer was BatchNexus. I redesigned the interface and built the access rules, so each of the six roles sees what their job needs.", result: "3rd place and Most Enterprise-Ready Solution", link: "/works/batchnexus", link_label: "Read the case study", pictures: "/story/batchnexus.webp | BatchNexus dashboard with today's shipments, a cold-chain alert and a throughput chart\n/story/cyberhack-2026.webp | Two teammates on stage at CyberHack 2026 holding the prize boards for 3rd Place and Most Enterprise-Ready Solution" },
      { tab: "Film", look: "film", title: "One last walk through the office.", text: "For our volunteer farewell I scanned our office with my phone and turned it into a cloud of points. You walk out of it backwards, past a year of our photos, until the room is real again.", result: "", link: "/works/bundle-of-joy", link_label: "Read the story", pictures: "/works/bundle-of-joy/room.mp4 | The camera moves backwards through an office made of points and glowing bubbles, until the points turn into the real front office\n/works/bundle-of-joy/room-poster.webp\n/works/bundle-of-joy/room-tall.mp4\n/works/bundle-of-joy/room-tall-poster.webp" },
      { tab: "Share", look: "stamps", title: "The people are part of the story, too.", text: "As a volunteer at ITS Global Engagement I met a lot of people, and in the fall of 2026 I was a buddy for international students, too. Those connections matter to me just as much as the things we made.", result: "three stamps from FS², our student booth event", link: "/about#people", link_label: "More about me", pictures: "/story/stamp-korea.webp | Red stamp of a Korean pavilion\n/story/stamp-taiwan.webp | Red stamp of Taipei 101\n/story/stamp-germany.webp | Red stamp of a Hanseatic town in Germany" },
      { tab: "Write", look: "note", title: "", text: "", result: "", link: "", link_label: "", pictures: "" },
    ]],
    intro: ["Informatics student at ITS in Surabaya.", "I study Informatics at ITS in Surabaya, and spent 2026 on the media team of ITS Global Engagement.", "I study Informatics at ITS in Surabaya, and I’m on the media team of ITS Global Engagement.", "Hi, I’m Hilman. I study Informatics at ITS and explore ideas through design, film, photography, motion, and code. This is my little corner of the internet — come have a look around."],
  },
  about: {
    timeline: [[
      { year: "July 2023 – July 2024", text: "Coordinator of Daarul Rahman III Media", place: "PonPes Daarul Rahman III Depok" },
      { year: "July 2023 – July 2024", text: "Islamic Religious Education Teacher", place: "PonPes Daarul Rahman III Depok" },
      { year: "June 2021 – June 2023", text: "Graphic Design and Editing", place: "Daarul Rahman III Media" },
    ], [
      { year: "February 2026 – now", text: "Media & Information volunteer", place: "ITS Global Engagement", did: "After movies for four of our programs, live reports, photos and print.\nThe volunteer profile video, and the three films of our farewell.\nSmall websites for our events: an invitation, a digital passport and a puzzle race.\nIn December, a class on after movies for the next volunteers.", link: "/works?stream=film", link_label: "See the films" },
      { year: "2026", text: "Vice Coordinator, CommTECH", place: "ITS Global Engagement", did: "Two short programs for international students, twelve days each.\nI planned the days and the visits, designed the print, and led two of the visits and a closing ceremony.\nOn the last day of the first one I also finished its after movie.", link: "https://youtu.be/_hi5oG1QzWQ", link_label: "Watch the after movie" },
      { year: "July 2023 – July 2024", text: "Coordinator of Daarul Rahman III Media", place: "PonPes Daarul Rahman III Depok" },
      { year: "July 2023 – July 2024", text: "Islamic Religious Education Teacher", place: "PonPes Daarul Rahman III Depok" },
      { year: "June 2021 – June 2023", text: "Graphic Design and Editing", place: "Daarul Rahman III Media" },
    ], [
      { year: "February 2026 – December 2026", text: "Media & Information volunteer", place: "ITS Global Engagement", did: "After movies for four of our programs, live reports, photos and print.\nThe volunteer profile video, and the three films of our farewell.\nSmall websites for our events: an invitation, a digital passport and a puzzle race.\nIn December, a class on after movies for the next volunteers.", link: "/works?stream=film", link_label: "See the films" },
      { year: "2026", text: "Vice Coordinator, CommTECH", place: "ITS Global Engagement", did: "Two short programs for international students, twelve days each.\nI planned the days and the visits, designed the print, and led two of the visits and a closing ceremony.\nOn the last day of the first one I also finished its after movie.", link: "https://youtu.be/_hi5oG1QzWQ", link_label: "Watch the after movie" },
      { year: "July 2023 – July 2024", text: "Coordinator of Daarul Rahman III Media", place: "PonPes Daarul Rahman III Depok" },
      { year: "July 2023 – July 2024", text: "Islamic Religious Education Teacher", place: "PonPes Daarul Rahman III Depok" },
      { year: "June 2021 – June 2023", text: "Graphic Design and Editing", place: "Daarul Rahman III Media" },
    ]],
    lede: ["An Informatics student at ITS, with a soft spot for the creative side of things."],
    story: [[
      "My days move between graphic design, video editing, motion, photography, and code. I like exploring how they can work together — an idea might become an image, a moving story, or something you can actually interact with.",
      "This notebook brings those parts of me together. The things I make, the thinking behind them, and the little discoveries I want to keep.",
    ], [
      "My days move between graphic design, video editing, motion, photography, and code. I like exploring how they can work together: an idea might become an image, a moving story, or something you can actually interact with.",
      "This notebook brings those parts of me together. The things I make, the thinking behind them, and the little discoveries I want to keep.",
    ]],
    community_heading: ["Good things happen together."],
    community_story: ["Through organisations and ITS Global Engagement, I get to meet people, collaborate, and share experiences. Those connections matter to me just as much as the things we make."],
  },
  connect: {
    availability: ["Let’s talk about creative projects, tech, and collaborations — or simply get to know each other.", "Let’s talk about creative projects, tech, and collaborations, or simply get to know each other."],
    note: ["A small hello is a good place to start."],
  },
};

/**
 * JSONB can reorder object keys; content equality must not depend on their
 * order. Nor on blanks: Studio's form stores every field of a row, so one the
 * default never had comes back as an empty string.
 */
function sameContent(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length
      && left.every((item, index) => sameContent(item, right[index]));
  }
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const keys = new Set([...Object.keys(leftRecord), ...Object.keys(rightRecord)]);
  return [...keys].every((key) => sameContent(leftRecord[key] ?? "", rightRecord[key] ?? ""));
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
