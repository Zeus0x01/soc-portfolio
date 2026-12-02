import Link from "next/link";
import { About } from "@/components/About";
import { Animations } from "@/components/Animations";
import { Certifications } from "@/components/Certifications";
import { Contact } from "@/components/Contact";
import { Experience } from "@/components/Experience";
import { Hero } from "@/components/Hero";
import { Lab } from "@/components/Lab";
import { LatestNotes } from "@/components/LatestNotes";
import { LogTicker } from "@/components/LogTicker";
import { Projects } from "@/components/Projects";
import { Skills } from "@/components/Skills";
import {
  getPublicProfile,
  getPublicSiteSettings,
  listPublicCategories,
  listPublicPosts,
} from "@/lib/cms/public";

export const revalidate = 60;

export default async function Home() {
  const [posts, categories, profile, settings] = await Promise.all([
    listPublicPosts(),
    listPublicCategories(),
    getPublicProfile(),
    getPublicSiteSettings(),
  ]);

  return (
    <main className="shell" id="main">
      <Animations />
      <Hero
        profile={profile}
        categoryCount={categories.length}
        noteCount={posts.length}
      />
      <LogTicker />

      <About profile={profile} />
      <Skills profile={profile} />
      <Experience profile={profile} />
      <Projects profile={profile} />
      <Certifications profile={profile} />
      <Lab profile={profile} />
      <LatestNotes posts={posts.slice(0, 3)} />
      <Contact profile={profile} />

      <footer className="foot">
        <span>{settings.footerNote}</span>
        <nav className="foot__nav" aria-label="Footer">
          <Link href="/blog">blog</Link>
          <Link href="/#work">work</Link>
          <Link href="/#contact">contact</Link>
        </nav>
        <a className="foot__top" href="#top">
          {profile.name} · top ↑
        </a>
      </footer>
    </main>
  );
}
