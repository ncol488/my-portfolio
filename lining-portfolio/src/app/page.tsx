import HomeComponent from "@/components/Home";
import About from "@/components/About";

import Projects from "@/components/Projects";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import ShaderBackground from "@/components/ShaderBackground";

export default function Home() {
  return (
    <main className="relative isolate">
      <ShaderBackground />
      <HomeComponent />
      <About />
      <Projects />
      <Contact />
      <Footer />
    </main>
  );
}
