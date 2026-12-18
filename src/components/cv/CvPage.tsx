import { Footer } from "../layout/Footer";
import { Navbar } from "../layout/Navbar";
import { ContactSection } from "./ContactSection";
import { EducationSection } from "./EducationSection";
import { ExperienceSection } from "./ExperienceSection";
import { Hero } from "./Hero";
import { InterviewSection } from "./InterviewSection";
import { ProfileSection } from "./ProfileSection";
import { ProjectsSection } from "./ProjectsSection";
import { SkillsSection } from "./SkillsSection";

/** CV web de una sola página con secciones ancladas. */
export function CvPage() {
  return (
    <div className="cv-root relative min-h-screen">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ink focus:shadow-2xl print:hidden"
      >
        Saltar al contenido
      </a>

      <Navbar />

      <main id="contenido" tabIndex={-1} className="outline-none">
        <Hero />
        <ProfileSection />
        <ExperienceSection />
        <ProjectsSection />
        <SkillsSection />
        <EducationSection />
        <InterviewSection />
        <ContactSection />
      </main>

      <Footer />
    </div>
  );
}
