import type { Metadata } from "next";
import { aboutPhoto } from "@/components/about-sheet";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { Pic } from "@/components/cld-image";
import { ConnectForm } from "@/components/connect/connect-form";
import { WaysToReach } from "@/components/connect/ways-to-reach";
import { LocalTime } from "@/components/story/local-time";
import { getPage, getSettings, load } from "@/lib/data";
import { resolveProfileData } from "@/lib/profile";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { publicEmail, waysToReach } from "@/lib/ways-to-reach";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Connect",
  description: "Write to Hilman about a project, an internship, or something you’d love to make together. English or Indonesian, both work.",
};

/**
 * One yellow page. Whoever wants his address finds it under the title; whoever
 * would rather write now has the card right beside it.
 */
export default async function ConnectPage() {
  // The card is the point of this page, so a failed read of the surrounding
  // copy must not stop a visitor from writing to Hilman.
  const [pageRes, aboutRes, settingsRes] = await Promise.all([load(() => getPage("connect")), load(() => getPage("about")), load(getSettings)]);
  const settings = settingsRes.ok ? settingsRes.value : DEFAULT_SETTINGS;
  const d = resolveProfileData("connect", pageRes.ok ? pageRes.value?.data : undefined);
  const about = resolveProfileData("about", aboutRes.ok ? aboutRes.value?.data : undefined);
  const photo = aboutPhoto(about);

  return (
    <div className="connect">
      <div className="mx-auto grid max-w-wide gap-x-14 gap-y-6 px-5 pb-8 pt-5 sm:gap-y-10 sm:px-8 sm:pb-14 sm:pt-9 lg:min-h-[calc(100svh-4rem-1px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] lg:items-center lg:px-12 lg:py-10">
        <header>
          <h1 className="relative inline-block font-display text-[clamp(2.375rem,11vw,4.5rem)] font-semibold leading-none tracking-[-0.03em] lg:text-[clamp(3rem,min(5.2vw,11svh),5rem)]">
            Let’s talk.
            <span aria-hidden className="absolute -bottom-[0.16em] left-0 w-[86%]">
              <HandDrawnReveal variant="underline2" tone="red" fluid strokeWidth={4} />
            </span>
          </h1>
          {d.lede && <p className="mt-5 max-w-md text-pretty text-lg leading-snug sm:mt-8">{d.lede}</p>}
          {d.availability && <p className="mt-2.5 max-w-md text-pretty font-semibold leading-snug sm:mt-4">{d.availability}</p>}
          <div className="mt-4 max-w-md sm:mt-7">
            <WaysToReach ways={waysToReach({ email: d.email, socials: settings.socials, cv: about.cv_url })} />
          </div>
          <LocalTime className="mt-2.5 text-sm sm:mt-4 text-[color:var(--soft-on-yellow)]" />
        </header>

        <ConnectForm
          note={d.note}
          email={publicEmail(d.email)}
          picture={photo && <Pic src={photo.src} alt="" width={148} height={185} sizes="74px" loading="eager" />}
        />
      </div>
    </div>
  );
}
