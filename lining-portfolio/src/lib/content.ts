/**
 * Build-time readers for content managed by the local admin
 * (`npm run admin`). These run on the server during `next build`,
 * so the exported site only contains what was uploaded at build time.
 */
import fs from "node:fs";
import path from "node:path";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const GALLERY_JSON = path.join(process.cwd(), "src", "content", "gallery.json");

export type Photo = { file: string; caption: string };

/** Public path of the resume (with a cache-busting version), or null. */
export function getResume(): { src: string; updated: Date } | null {
  const file = path.join(PUBLIC_DIR, "resume", "resume.pdf");
  if (!fs.existsSync(file)) return null;
  const updated = fs.statSync(file).mtime;
  return { src: `/resume/resume.pdf?v=${updated.getTime()}`, updated };
}

/** Gallery photos in display order, skipping any whose file is missing. */
export function getPhotos(): Photo[] {
  try {
    const list = JSON.parse(fs.readFileSync(GALLERY_JSON, "utf8")) as Photo[];
    return list.filter(
      (photo) =>
        typeof photo?.file === "string" &&
        fs.existsSync(
          path.join(PUBLIC_DIR, "gallery", path.basename(photo.file)),
        ),
    );
  } catch {
    return [];
  }
}
