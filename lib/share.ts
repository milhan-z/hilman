import { mediaSrc } from "./cloudinary";

export interface ShareImage {
  url: string;
  width?: number;
  height?: number;
  alt: string;
}

/**
 * The picture under a shared link.
 *
 * Chats cut it to about two by one, and not every one of them can read WebP,
 * so it is always a JPEG that has that shape already. A cover that ships with
 * the site has one beside it; Cloudinary cuts one from a cover chosen in
 * Studio.
 */
export function shareImage(src: string | null | undefined, alt: string): ShareImage | null {
  const found = mediaSrc(src, { width: 1200 });
  if (!found) return null;
  const own = /^(\/works\/[^/]+)\/card\.webp$/.exec(found);
  if (own) return { url: `${own[1]}/share.jpg`, width: 1200, height: 630, alt };
  const cut = found.replace("/f_auto,q_auto,w_1200,c_limit/", "/f_jpg,q_auto,w_1200,h_630,c_fill/");
  return cut === found ? { url: found, alt } : { url: cut, width: 1200, height: 630, alt };
}
