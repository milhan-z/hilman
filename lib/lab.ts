import { parseStoryPhotos, type StoryPhoto } from "./home-story";
import { opens } from "./works-fields";

/**
 * What can be tried on the Lab page. The code of each is in
 * components/lab/registry.tsx under the same name; an idea picks one in
 * Studio, and `how` tells people how to do it at their own place.
 */
export const LAB_PLAY = {
  wall: {
    label: "The wall with somebody behind it",
    place: "On your own wall",
    how: "It works on a real wall too. Connect a projector, fill the screen, and drag the four corners to where the wall is. Then switch off the lights. Whoever is back there will keep busy by themselves.",
  },
} as const;

export type LabPlay = keyof typeof LAB_PLAY;

/** Something he wants to make, as the Lab shows it. */
export interface LabIdea {
  title: string;
  when: string;
  text: string[];
  /** The first version of it, when there is one to try. */
  play: LabPlay | null;
  /** One picture or one short clip. */
  media: StoryPhoto | null;
  link: string;
  linkLabel: string;
}

const string = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * The rows of Studio → Pages → Lab that can be shown, the ones you can try
 * first. A title is enough. One that leads to a work that is not on the site
 * keeps its words and loses the link, and while the works cannot be read
 * (`works` is missing) every link stays.
 */
export function labIdeas(rows: unknown, works?: string[]): LabIdea[] {
  if (!Array.isArray(rows)) return [];
  const ideas = rows.flatMap((row): LabIdea[] => {
    const title = string(row?.title);
    if (!title) return [];
    const [media] = parseStoryPhotos(row.pictures);
    const link = string(row.link);
    const play = string(row.play);
    return [{
      title,
      when: string(row.when),
      text: string(row.text).split(/\n+/).map((line) => line.trim()).filter(Boolean),
      play: play in LAB_PLAY ? (play as LabPlay) : null,
      media: media ? { src: media.src, alt: media.alt.trim() } : null,
      link: link && works && !opens(link, works) ? "" : link,
      linkLabel: string(row.link_label) || "See more",
    }];
  });
  return [...ideas.filter((idea) => idea.play), ...ideas.filter((idea) => !idea.play)];
}
