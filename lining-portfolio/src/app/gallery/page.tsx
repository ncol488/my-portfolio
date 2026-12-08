import type { Metadata } from "next";
import Page from "@/components/Page";
import { assetPath } from "@/lib/asset-path";
import { getPhotos } from "@/lib/content";

export const metadata: Metadata = {
  title: "Gallery | Lining Ao",
};

const INSTAGRAM = "https://www.instagram.com/box0fnapkins/";

export default function GalleryPage() {
  const photos = getPhotos();

  return (
    <main>
      <Page
        id="gallery"
        number="3.0"
        title="Gallery"
        background="bg-page-light"
      >
        {photos.length ? (
          // Masonry columns keep each photo at its own proportions
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {photos.map((photo) => (
              <figure key={photo.file} className="mb-4 break-inside-avoid">
                <a
                  href={assetPath(`/gallery/${photo.file}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {/* Static export: plain img keeps each photo's own size */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={assetPath(`/gallery/${photo.file}`)}
                    alt={photo.caption || "Photograph"}
                    loading="lazy"
                    className="block h-auto w-full bg-page-grey"
                  />
                </a>
                {photo.caption && (
                  <figcaption className="label mt-2 border-t border-rule pt-2 font-normal">
                    {photo.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        ) : (
          <div className="flex flex-1 items-center">
            <p className="text-black/70">Photos coming soon.</p>
          </div>
        )}

        <p className="mt-6 border-t border-rule pt-3 text-base">
          More on{" "}
          <a
            href={INSTAGRAM}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-2 hover:decoration-2"
          >
            Instagram ↗
          </a>
        </p>
      </Page>
    </main>
  );
}
