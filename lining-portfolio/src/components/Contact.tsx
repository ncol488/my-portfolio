"use client";
import Image from "next/image";
import { assetPath } from "@/lib/asset-path";

export default function Contact() {
  return (
    <section
      id="contact"
      className="relative z-10 flex min-h-screen justify-center bg-transparent px-6 py-20 md:px-12"
    >
      <div className="w-full max-w-5xl">
        <div className="mb-[-1px] flex h-16 w-72 items-center rounded-t-xl bg-[#EBCFB5] px-6">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-black/60">
            Contact / 04
          </span>
        </div>
        <div className="rounded-b-2xl rounded-tr-2xl border-t border-white/60 bg-[#EBCFB5]/90 p-6 shadow-[0_12px_40px_rgba(23,23,23,0.08)] backdrop-blur-sm sm:p-10 md:p-12">
          <div className="mb-8 flex items-center justify-between gap-4">
            <h1 className="text-4xl font-bold sm:text-5xl md:text-6xl">
              CONTACT ME :D
            </h1>
            <span className="hidden font-mono text-xs uppercase tracking-[0.18em] text-black/50 sm:block">
              Open invitation
            </span>
          </div>
          <div className="flex flex-col items-center gap-8 md:flex-row md:justify-between">
            <div className="relative h-48 w-48 shrink-0 sm:h-56 sm:w-56">
              <Image
                src={assetPath("/mascot.svg")}
                alt="Mascot"
                fill
                className="object-contain"
              />
            </div>
            <div className="w-full rounded-xl border border-black/10 bg-white/45 p-6 text-center md:max-w-xl md:p-8 md:text-right">
              <a
                href="mailto:nicolea25418@gmail.com"
                className="block break-words text-xl font-bold text-black underline decoration-black/30 decoration-2 underline-offset-4 transition hover:decoration-blue-700 sm:text-2xl md:text-3xl"
              >
                nicolea25418@gmail.com
              </a>
              <p className="ml-auto mt-4 max-w-sm text-base leading-relaxed text-black/70 sm:text-lg">
                Feel free to contact me with any inquiries or questions
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
