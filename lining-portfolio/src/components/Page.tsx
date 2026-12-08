import type { ReactNode } from "react";

type PageProps = {
  id: string;
  /** Section number, e.g. "2.0" */
  number: string;
  title: string;
  /** Tailwind background class, e.g. "bg-page-cream" */
  background: string;
  /** Narrow left column: a short note about the section */
  aside?: ReactNode;
  children: ReactNode;
  /** Skip the number/title header row (the page leads with its own heading) */
  hideHeader?: boolean;
};

/**
 * One full-screen "page" of the portfolio, laid out like a brand-guidelines
 * spread: a narrow note column and a wide content column, split by hairlines.
 * It fills the screen below the 4rem nav bar, whose bottom hairline
 * doubles as the top line of the header.
 */
export default function Page({
  id,
  number,
  title,
  background,
  aside,
  children,
  hideHeader = false,
}: PageProps) {
  return (
    <section
      id={id}
      className={`relative flex min-h-[calc(100svh-4rem)] ${background}`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col px-5 pb-5 pt-3 md:px-8">
        {/* Header row */}
        {!hideHeader && (
          <header className="grid grid-cols-[1fr_3fr] gap-x-4 md:grid-cols-[1fr_4fr] md:gap-x-6">
            <p className="label font-normal">{number}</p>
            <h2 className="text-2xl md:text-3xl">{title}</h2>
          </header>
        )}

        {/* Body */}
        <div
          className={`grid flex-1 ${hideHeader ? "" : "mt-6 border-t border-rule pt-4"} gap-x-4 gap-y-6 md:grid-cols-[1fr_4fr] md:gap-x-6`}
        >
          {aside ? (
            <>
              <div className="text-sm leading-snug">{aside}</div>
              <div className="flex flex-col">{children}</div>
            </>
          ) : (
            // No note column: content runs from the left wall, full width
            <div className="flex flex-col md:col-span-2">{children}</div>
          )}
        </div>
      </div>
    </section>
  );
}
