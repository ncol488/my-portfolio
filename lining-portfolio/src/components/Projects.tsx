"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import ShaderGallery from "@/components/ShaderGallery";
import { assetPath } from "@/lib/asset-path";

type Project = {
  name: string;
  description: string;
  image: string;
  stack: string[];
  url: string;
  role?: string;
  year?: string;
  repo?: string;
};

const projects: Project[] = [
  {
    name: "Matcha Mart",
    description:
      "A matcha e-commerce app for browsing and purchasing matcha products. Built with a clean, modern interface for a seamless shopping experience.",
    image: assetPath("/matcha-mart.png"),
    stack: ["React", "E-Commerce"],
    url: "https://matcha-mart.netlify.app/",
  },
  {
    name: "The Fading Tail",
    description:
      "A browser-based game following the journey of a cat. Built entirely in vanilla JavaScript with custom game logic and interactive storytelling.",
    image: assetPath("/FadingTail.png"),
    stack: ["JavaScript", "Browser Game"],
    url: "https://the-fading-tail.netlify.app/",
  },
  {
    name: "EduTrends",
    description:
      "A dashboard exploring trends in average tuition fees across Canadian undergraduate university programs from 2020 to 2024. Filter by year, field of study, and compare across institutions.",
    image: assetPath("/dashboard.png"),
    stack: ["React", "Data", "Dashboard"],
    url: "https://edutrends.netlify.app/",
  },
];

const images = projects.map((project) => project.image);
const total = projects.length;
const pad = (value: number) => String(value).padStart(2, "0");

export default function Projects() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduceMotion = useReducedMotion();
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
    <section
      id="projects"
      className="relative isolate min-h-screen bg-transparent px-4 py-20 md:px-12"
    >
      <div className="relative z-10 mx-auto max-w-6xl">
        <h1 className="mb-8" style={{ fontSize: "clamp(2rem, 8vw, 3.75rem)" }}>
          PROJECTS
        </h1>

        <div
          role="tablist"
          aria-label="Projects"
          onKeyDown={onKeyDown}
          className="relative z-10 -mb-px flex items-end gap-1 overflow-x-auto [scrollbar-width:none]"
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
                className="shrink-0 whitespace-nowrap rounded-t-xl pl-4 pr-10 text-left font-bold uppercase text-neutral-900 outline-none transition-all duration-300 focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-4"
                style={{
                  backgroundColor: selected ? "#D9D9D9" : "#C8C7C7",
                  clipPath: "polygon(0 0, 85% 0, 100% 100%, 0 100%)",
                  paddingTop: selected ? 14 : 8,
                  paddingBottom: selected ? 12 : 8,
                  fontSize: selected ? "1rem" : "0.875rem",
                  opacity: selected ? 1 : 0.85,
                }}
              >
                <span className="mr-2 font-mono text-xs font-normal opacity-60">
                  {pad(index + 1)}
                </span>
                {item.name}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id="projects-panel"
          aria-labelledby={`tab-${active}`}
          className="rounded-b-[10px] rounded-tr-[10px] p-5 transition-colors duration-500 md:p-8"
          style={{
            backgroundColor: "#D9D9D9",
            borderTopLeftRadius: active === 0 ? 0 : 10,
            boxShadow: "4px 4px 10px rgba(0,0,0,0.2)",
          }}
        >
          <div className="grid items-stretch gap-6 md:min-h-[26rem] md:grid-cols-[1.35fr_1fr] md:gap-10">
            <div className="relative aspect-[16/10] w-full self-start overflow-hidden rounded-[10px] bg-black/10 shadow-[2px_2px_8px_rgba(0,0,0,0.18)]">
              <ShaderGallery
                images={images}
                activeIndex={active}
                alt={`${project.name} screenshot`}
                className="h-full w-full"
              />
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
                transition={{ duration: reduceMotion ? 0 : 0.25 }}
                className="flex flex-col gap-5 tracking-normal"
              >
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-black/60">
                  File {pad(active + 1)} / {pad(total)}
                </p>

                <h2 className="text-3xl font-bold leading-tight md:text-4xl">
                  {project.name}
                </h2>

                <p className="max-w-prose text-left text-base leading-relaxed text-neutral-800">
                  {project.description}
                </p>

                <dl className="grid grid-cols-[4.5rem_1fr] items-baseline gap-x-3 gap-y-2 font-mono text-sm">
                  {project.role && (
                    <>
                      <dt className="text-xs uppercase text-black/55">Role</dt>
                      <dd>{project.role}</dd>
                    </>
                  )}
                  {project.year && (
                    <>
                      <dt className="text-xs uppercase text-black/55">Year</dt>
                      <dd>{project.year}</dd>
                    </>
                  )}
                  <dt className="text-xs uppercase text-black/55">Stack</dt>
                  <dd className="flex flex-wrap gap-2">
                    {project.stack.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-black/30 px-3 py-1 text-xs"
                      >
                        {item}
                      </span>
                    ))}
                  </dd>
                </dl>

                <div className="mt-auto flex flex-wrap gap-3 pt-2">
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-full bg-black px-6 py-3 text-sm text-white transition hover:bg-neutral-800"
                  >
                    Visit project ↗
                  </a>
                  {project.repo && (
                    <a
                      href={project.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-full border-2 border-black px-6 py-3 text-sm text-black transition-colors duration-200 hover:bg-black hover:text-white"
                    >
                      Code ↗
                    </a>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
