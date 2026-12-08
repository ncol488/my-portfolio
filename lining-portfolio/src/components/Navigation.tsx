"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { assetPath } from "@/lib/asset-path";

const navLinks = [
  { number: "1.0", label: "About", href: "/", background: "bg-page-blue" },
  {
    number: "2.0",
    label: "Projects",
    href: "/projects",
    background: "bg-page-cream",
  },
  {
    number: "3.0",
    label: "Gallery",
    href: "/gallery",
    background: "bg-page-light",
  },
  {
    number: "4.0",
    label: "Resume",
    href: "/resume",
    background: "bg-page-moss",
  },
  {
    number: "5.0",
    label: "Contact",
    href: "/contact",
    background: "bg-page-grey",
  },
];

export default function Navigation() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // usePathname may include a trailing slash on exported pages
  const current = pathname.replace(/\/$/, "") || "/";
  const activeLink =
    navLinks.find((link) => link.href === current) ?? navLinks[0];

  // Same look as a page header: small number, plain heading text
  const linkClass = (href: string) =>
    `font-heading text-lg font-medium tracking-[-0.02em] transition-colors ${
      href === activeLink.href
        ? "text-black underline decoration-1 underline-offset-4"
        : "text-black/55 hover:text-black"
    }`;

  return (
    // Takes the current page's colour so the bar and page read as one
    <nav className={`relative z-50 h-16 ${activeLink.background}`}>
      {/* Header-style bar: hairline above and below, label column + links */}
      <div className="mx-auto h-16 max-w-6xl px-5 md:px-8">
        <div className="grid h-full grid-cols-[1fr_auto] items-center gap-x-4 border-y border-rule md:grid-cols-[1fr_4fr] md:gap-x-6">
          <Link
            href="/"
            className="flex w-fit items-center"
            aria-label="Lining Ao, home"
          >
            <Image
              src={assetPath("/logo-cat.svg")}
              alt=""
              width={80}
              height={80}
              priority
              className="h-12 w-12"
            />
          </Link>

          <div className="hidden items-baseline gap-8 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={
                  link.href === activeLink.href ? "page" : undefined
                }
                className={linkClass(link.href)}
              >
                <span className="label mr-2 font-normal text-black/50">
                  {link.number}
                </span>
                {link.label}
              </Link>
            ))}
          </div>

          <button
            type="button"
            className="label justify-self-end border border-black px-3 py-1.5 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          className={`absolute left-0 right-0 top-16 flex flex-col border-b border-rule px-5 py-2 md:hidden ${activeLink.background}`}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={link.href === activeLink.href ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
              className={`py-2 ${linkClass(link.href)}`}
            >
              <span className="label mr-2 font-normal text-black/50">
                {link.number}
              </span>
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
