import type { Metadata } from "next";
import Projects from "@/components/Projects";

export const metadata: Metadata = {
  title: "Projects | Lining Ao",
};

export default function ProjectsPage() {
  return (
    <main>
      <Projects />
    </main>
  );
}
