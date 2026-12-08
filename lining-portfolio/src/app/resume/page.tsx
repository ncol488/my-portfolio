import type { Metadata } from "next";
import Page from "@/components/Page";
import { assetPath } from "@/lib/asset-path";
import { getResume } from "@/lib/content";

export const metadata: Metadata = {
  title: "Resume | Lining Ao",
};

export default function ResumePage() {
  const resume = getResume();

  return (
    <main>
      <Page id="resume" number="4.0" title="Resume" background="bg-page-moss">
        {resume ? (
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="label font-normal text-black/70">
                Updated{" "}
                {resume.updated.toLocaleDateString("en-CA", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <a
                href={assetPath(resume.src)}
                download="Lining-Ao-Resume.pdf"
                className="btn btn-solid"
              >
                Download PDF ↓
              </a>
            </div>
            <iframe
              src={assetPath(resume.src)}
              title="Resume"
              className="min-h-[70vh] w-full flex-1 border border-rule bg-white"
            />
          </div>
        ) : (
          <div className="flex flex-1 items-center">
            <p className="text-black/70">Resume coming soon.</p>
          </div>
        )}
      </Page>
    </main>
  );
}
