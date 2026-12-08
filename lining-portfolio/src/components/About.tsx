import Image from "next/image";
import Link from "next/link";
import Page from "@/components/Page";
import { assetPath } from "@/lib/asset-path";

export default function About() {
  return (
    <Page
      id="about"
      number="1.0"
      title="About."
      hideHeader
      background="bg-page-blue"
    >
      <div className="grid flex-1 items-center gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="max-w-2xl">
          <h1>About.</h1>

          <p className="mt-8 text-base md:text-lg">
            My name is Nicole, and I&apos;m a fourth-year Software Engineering
            student at the University of Ottawa. I was a crafty kid but
            adulthood dulled the zest I once had. Here I am to cultivate that
            curiosity again.
          </p>

          <dl className="mt-8 grid grid-cols-[6rem_1fr] gap-y-2 border-t border-rule pt-3 text-base">
            <dt className="label pt-1">Outside tech</dt>
            <dd>
              I like journalling, photography, fencing, and just about
              anything. I want to try everything! Apparently that includes
              food, so follow my{" "}
              <a
                href="https://beliapp.co/profile/ncole"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-1 underline-offset-2 hover:decoration-2"
              >
                Beli ↗
              </a>
            </dd>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/resume" className="btn btn-solid">
              Resume
            </Link>
            <a
              href="https://www.linkedin.com/in/nicole-a-3b3324254"
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              LinkedIn ↗
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-64 sm:w-80 lg:w-full">
          <Image
            src={assetPath("/hero-star.svg")}
            alt=""
            width={200}
            height={200}
            className="absolute -top-4 right-0 h-16 w-16 lg:h-20 lg:w-20"
          />
          <Image
            src={assetPath("/hero-cat.svg")}
            alt="Hand-drawn cat illustration waving"
            width={600}
            height={600}
            priority
            className="h-auto w-full object-contain"
          />
        </div>
      </div>
    </Page>
  );
}
