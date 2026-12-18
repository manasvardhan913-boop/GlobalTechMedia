import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { GraduationCap, FolderKanban, Building2, CalendarDays, Users, Newspaper, MessageCircle, Trophy, Briefcase, Shield } from "lucide-react";
import Logo from "@/components/Logo";

const steps: { title: string; text: string; Icon: LucideIcon }[] = [
  { title: "Discover", text: "Follow technology topics and read what members share.", Icon: Newspaper },
  { title: "Learn", text: "Follow step-by-step roadmaps and ask questions in the community.", Icon: GraduationCap },
  { title: "Build", text: "Turn what you learn into projects you can show.", Icon: FolderKanban },
  { title: "Collaborate", text: "Find teammates, join projects and take on challenges.", Icon: Users },
  { title: "Get found", text: "Meet companies and discover internships and jobs.", Icon: Briefcase },
];

const audiences: { title: string; text: string; Icon: LucideIcon }[] = [
  { title: "Students", text: "Learn with roadmaps, show your projects and find genuine opportunities.", Icon: GraduationCap },
  { title: "Developers", text: "Share what you know, publish your portfolio and build with others.", Icon: FolderKanban },
  { title: "Companies", text: "Share your work, post challenges and jobs, and meet capable people.", Icon: Building2 },
  { title: "Colleges", text: "Run events and connect your students with the technology industry.", Icon: CalendarDays },
  { title: "Mentors", text: "Answer questions, guide learners and review projects.", Icon: Users },
];

const features: { title: string; text: string; Icon: LucideIcon }[] = [
  { title: "Tech Feed", text: "A technology-only feed with photos and videos, built for learning rather than endless scrolling.", Icon: Newspaper },
  { title: "Community", text: "Ask technical questions and mark the answer that solved it.", Icon: MessageCircle },
  { title: "Projects and teams", text: "Publish your work and ask others to join your team.", Icon: FolderKanban },
  { title: "Challenges and events", text: "Take on company challenges and join hackathons and workshops.", Icon: Trophy },
  { title: "Jobs and internships", text: "Listings from companies that have been checked by our team.", Icon: Briefcase },
  { title: "Learning roadmaps", text: "Ten technology paths from beginner to advanced, with progress tracking.", Icon: GraduationCap },
];

const trust = [
  "Technology only: no memes, no celebrity news.",
  "Companies and events show whether they have been verified by our team.",
  "Every member can report content, block people and control who can message them.",
  "You can download your data or delete your account at any time.",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f0f2f5] text-[#050505]">
      <div
        className="text-white"
        style={{
          background:
            "radial-gradient(ellipse at 15% 0%, rgba(24,119,242,0.40), transparent 55%), radial-gradient(ellipse at 90% 15%, rgba(124,58,237,0.38), transparent 50%), #0b1020",
        }}
      >
        <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" aria-label="GlobalTechMedia home">
            <Logo size={36} tone="dark" textClass="text-xl" />
          </Link>
          <nav className="hidden gap-8 text-sm text-gray-300 md:flex">
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#safety" className="hover:text-white">Safety</a>
          </nav>
          <div className="flex items-center gap-2 text-sm">
            <Link href="/login" className="rounded-lg px-4 py-2 text-gray-200 hover:bg-white/10">Log in</Link>
            <Link href="/signup" className="rounded-lg bg-[#1877f2] px-4 py-2 font-semibold text-white hover:bg-[#166fe5]">Create account</Link>
          </div>
        </header>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-24 pt-14 md:grid-cols-2 md:pt-20">
          <div>
            <p className="inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1 text-xs font-medium text-gray-200">
              Early access, invite only
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Discover technology.
              <br />
              <span className="bg-gradient-to-r from-[#60a5fa] to-[#a78bfa] bg-clip-text text-transparent">Build innovation.</span>
              <br />
              Connect opportunities.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-gray-300">
              A global technology network where students, developers, companies and colleges learn together, build projects, and find real opportunities.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="rounded-lg bg-[#1877f2] px-7 py-3 text-lg font-semibold text-white hover:bg-[#166fe5]">
                Create your account
              </Link>
              <Link href="/login" className="rounded-lg border border-white/25 px-7 py-3 text-lg font-semibold text-white hover:bg-white/10">
                Log in
              </Link>
            </div>
            <p className="mt-4 text-sm text-gray-400">You need an invite code during early access. Ask the team for one.</p>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-[#1877f2]/30 to-[#7c3aed]/30 blur-2xl" />
            <div className="relative rounded-2xl bg-white p-5 text-[#050505] shadow-2xl">
              <p className="text-xs font-medium uppercase tracking-wide text-[#65676b]">Preview of the Tech Feed</p>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e7f3ff] font-semibold text-[#1877f2]">A</span>
                <div>
                  <p className="text-sm font-semibold">A member</p>
                  <p className="text-xs text-[#65676b]">Programming</p>
                </div>
              </div>
              <h2 className="mt-3 text-lg font-semibold">Python tip: list comprehensions</h2>
              <p className="mt-1 text-sm text-[#3a3b3c]">Build a list in one line instead of a loop with append. Keep them short and easy to read.</p>
              <div className="mt-4 flex gap-5 border-t border-[#e4e6eb] pt-3 text-sm text-[#65676b]">
                <span>Like</span>
                <span>Comment</span>
                <span>Save</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-bold tracking-tight">From curiosity to opportunity</h2>
        <p className="mt-2 max-w-2xl text-[#65676b]">One place to learn, build and be found, in five steps.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-2xl bg-white p-5 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#1877f2] to-[#7c3aed] text-white">
                <s.Icon size={22} />
              </span>
              <p className="mt-4 text-xs font-semibold text-[#65676b]">STEP {i + 1}</p>
              <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-[#65676b]">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-3xl font-bold tracking-tight">Built for the whole technology community</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {audiences.map((a) => (
              <div key={a.title} className="rounded-2xl border border-[#e4e6eb] bg-[#f7f8fa] p-6">
                <a.Icon size={26} className="text-[#1877f2]" />
                <h3 className="mt-4 text-lg font-semibold">{a.title}</h3>
                <p className="mt-2 text-sm text-[#65676b]">{a.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-bold tracking-tight">Everything focused on technology</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e7f3ff] text-[#1877f2]">
                <f.Icon size={20} />
              </span>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-[#65676b]">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="safety" className="bg-[#0b1020] py-20 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center gap-3">
            <Shield size={28} className="text-[#a78bfa]" />
            <h2 className="text-3xl font-bold tracking-tight">Built to be trustworthy</h2>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {trust.map((t) => (
              <li key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5 text-gray-200">{t}</li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-gray-400">
            A verified badge means our team checked basic details. It is not a guarantee of any opportunity, and taking part in a challenge or applying for a job does not promise a reply or a result.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2 className="text-3xl font-bold tracking-tight">Ready to build in public?</h2>
        <p className="mt-3 text-[#65676b]">Join the early community and help shape GlobalTechMedia.</p>
        <Link href="/signup" className="mt-8 inline-block rounded-lg bg-[#1877f2] px-8 py-3 text-lg font-semibold text-white hover:bg-[#166fe5]">
          Create your account
        </Link>
      </section>

      <footer className="border-t border-[#dadde1] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-sm text-[#65676b]">
          <Logo size={26} textClass="text-base" />
          <p>
            &copy; 2026 GlobalTechMedia. All rights reserved.
            <Link href="/privacy" className="ml-4 hover:underline">Privacy</Link>
            <Link href="/terms" className="ml-4 hover:underline">Terms</Link>
          </p>
        </div>
      </footer>
    </main>
  );
}