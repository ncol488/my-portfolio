"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import Page from "@/components/Page";
import { assetPath } from "@/lib/asset-path";

type Project = {
  name: string;
  description: string;
  image: string;
  stack: string[];
  url: string;
  /** Flat panel colour from the site palette (Tailwind class) */
  color: string;
  role?: string;
  year?: string;
  repo?: string;
};

const projects: Project[] = [
  {
    name: "Matcha Mart",
    description:
      "A matcha e-commerce app for browsing and purchasing matcha products.",
    image: assetPath("/matcha-mart.png"),
    stack: ["React", "E-Commerce"],
    url: "https://matcha-mart.netlify.app/",
    color: "bg-page-moss",
  },
  {
    name: "The Fading Tail",
    description:
      "A browser-based game following the journey of a cat. Built entirely in vanilla JavaScript with custom game logic and interactive storytelling.",
    image: assetPath("/FadingTail.png"),
    stack: ["JavaScript", "Browser Game"],
    url: "https://the-fading-tail.netlify.app/",
    color: "bg-page-lilac",
  },
  {
    name: "EduTrends",
    description:
      "A dashboard exploring trends in average tuition fees across Canadian undergraduate university programs from 2020 to 2024. Filter by year, field of study, and compare across institutions.",
    image: assetPath("/dashboard.png"),
    stack: ["React", "Data", "Dashboard"],
    url: "https://edutrends.netlify.app/",
    color: "bg-page-blue",
  },
];

const total = projects.length;
const hostname = (url: string) => new URL(url).hostname;

export default function Projects() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const project = projects[active];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let next = active;
    if (event.key === "ArrowRight") next = (active + 1) % total;
    else if (event.key === "ArrowLeft") next = (active - 1 + total) % total;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = total - 1;
    else return;

    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <Page
      id="projects"
      number="2.0"
      title="Projects"
      background="bg-page-cream"
    >
      {/* Tab row */}
      <div
        role="tablist"
        aria-label="Projects"
        onKeyDown={onKeyDown}
        className="flex overflow-x-auto [scrollbar-width:none]"
      >
        {projects.map((item, index) => {
          const selected = index === active;
          return (
            <button
              key={item.name}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              role="tab"
              id={`tab-${index}`}
              aria-selected={selected}
              aria-controls="projects-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(index)}
              className={`label flex shrink-0 items-center gap-2 px-4 py-3 text-left outline-none focus-visible:underline focus-visible:underline-offset-4 ${
                selected
                  ? `${item.color} text-black`
                  : "bg-black/[0.06] font-normal text-black/60 hover:bg-black/10 hover:text-black"
              }`}
            >
              <span className="text-black/50">{index + 1}.</span>
              {item.name}
            </button>
          );
        })}
      </div>

      {/* Panel */}
      <div
        role="tabpanel"
        id="projects-panel"
        aria-labelledby={`tab-${active}`}
        className={`${project.color} flex flex-1 flex-col p-4 md:p-6`}
      >
        {/* Fills the rest of the screen; the screenshot stretches to match */}
        <div className="grid flex-1 gap-6 md:grid-cols-[2fr_1fr]">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-page-cream md:aspect-auto md:min-h-[24rem]">
            <Image
              src={project.image}
              alt={`${project.name} screenshot`}
              fill
              sizes="(min-width: 768px) 66vw, 100vw"
              className="object-cover object-top"
            />
          </div>

          <div className="flex flex-col">
            <h3 className="border-t border-rule pt-3 text-3xl">
              {project.name}
            </h3>

            <p className="mt-4 text-base">{project.description}</p>

            <dl className="mt-6 grid grid-cols-[4rem_1fr] gap-y-2 border-t border-rule pt-3 text-sm">
              {project.role && (
                <>
                  <dt className="label">Role</dt>
                  <dd>{project.role}</dd>
                </>
              )}
              {project.year && (
                <>
                  <dt className="label">Year</dt>
                  <dd>{project.year}</dd>
                </>
              )}
              <dt className="label">Stack</dt>
              <dd>{project.stack.join(", ")}</dd>
              <dt className="label">Link</dt>
              <dd>
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-1 underline-offset-2 hover:decoration-2"
                >
                  {hostname(project.url)}
                </a>
              </dd>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3 md:mt-auto md:pt-6">
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-solid"
              >
                Visit project ↗
              </a>
              {project.repo && (
                <a
                  href={project.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                >
                  Code ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
