"use client";

/**
 * The same page as app/(site)/error.tsx, one level up. A boundary does not
 * catch what goes wrong in the layout beside it, and the site's layout reads
 * from the database too. Without this a visitor got the browser's bare
 * "Application error".
 */
export { default } from "./(site)/error";
