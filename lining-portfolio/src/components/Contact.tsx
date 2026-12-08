import Image from "next/image";
import Page from "@/components/Page";
import { assetPath } from "@/lib/asset-path";

const links = [
  { label: "Email", href: "mailto:nicolea25418@gmail.com", external: false },
  {
    label: "Photography",
    href: "https://www.instagram.com/box0fnapkins/",
    external: true,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/nicole-a-3b3324254",
    external: true,
  },
  {
    label: "GitHub",
    href: "https://github.com/ncol488",
    external: true,
  },
];

export default function Contact() {
  return (
    <Page
      id="contact"
      number="5.0"
      title="Contact"
      background="bg-page-grey"
    >
      <div className="flex flex-1 flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="w-full max-w-md">
          <ul className="border-t border-rule">
            {links.map((link) => (
              <li key={link.label} className="border-b border-rule">
                <a
                  href={link.href}
                  {...(link.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="flex items-center justify-between py-3 font-heading text-xl font-medium tracking-[-0.02em] hover:underline hover:underline-offset-4"
                >
                  {link.label}
                  <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative aspect-square w-64 shrink-0 self-center sm:w-80 lg:w-[28rem]">
          <Image
            src={assetPath("/mascot.svg")}
            alt="Mascot"
            fill
            className="object-contain"
          />
        </div>
      </div>
    </Page>
  );
}
