import type { Metadata } from "next";
import Contact from "@/components/Contact";

export const metadata: Metadata = {
  title: "Contact | Lining Ao",
};

export default function ContactPage() {
  return (
    <main>
      <Contact />
    </main>
  );
}
