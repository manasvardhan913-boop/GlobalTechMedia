import Link from "next/link";

const roles = [
  { title: "Students", text: "Learn with roadmaps, show your projects, join challenges and find genuine opportunities." },
  { title: "Developers", text: "Share tutorials, publish your portfolio and collaborate on real projects." },
  { title: "Companies", text: "Share innovations, post challenges and jobs, and discover capable talent." },
  { title: "Colleges", text: "Connect your students with technology companies and innovation programs." },
  { title: "Mentors", text: "Guide learners, answer questions and review projects." },
];

const features = [
  { title: "Tech Feed", text: "A technology-only feed focused on learning, not endless scrolling." },
  { title: "Community", text: "Ask technical questions and get answers from people who build." },
  { title: "Projects", text: "Publish your work and find teammates to build with." },
  { title: "Challenges and events", text: "Solve problems from companies and join hackathons and workshops." },
  { title: "Jobs and internships", text: "Find technology careers from verified companies." },
  { title: "Learning roadmaps", text: "Step-by-step paths from beginner to advanced in ten technologies." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f0f2f5] text-[#050505]">
      <section className="mx-auto flex max-w-6xl flex-col items-center gap-10 px-6 py-16 md:flex-row md:py-24">
        <div className="md:w-1/2">
          <h1 className="text-5xl font-bold tracking-tight text-[#1877f2] md:text-6xl">GlobalTechMedia</h1>
          <p className="mt-4 text-2xl text-[#1c1e21]">Discover Technology. Build Innovation. Connect Opportunities.</p>
          <p className="mt-3 text-[#65676b]">
            One place where students, developers, companies and colleges learn, build projects, collaborate and find real opportunities in technology.
          </p>
        </div>
        <div className="w-full max-w-md md:w-1/2">
          <div className="rounded-xl bg-white p-6 shadow-lg">
            <Link href="/login" className="block w-full rounded-lg bg-[#1877f2] py-3 text-center text-lg font-semibold text-white hover:bg-[#166fe5]">
              Log in
            </Link>
            <div className="my-4 border-t border-[#dadde1]" />
            <Link href="/signup" className="block w-full rounded-lg bg-[#42b72a] py-3 text-center text-lg font-semibold text-white hover:bg-[#36a420]">
              Create new account
            </Link>
            <p className="mt-4 text-center text-xs text-[#65676b]">Free to join. Technology only: no memes, no celebrity news.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-12">
        <h2 className="text-2xl font-bold">Built for the whole technology community</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => (
            <div key={r.title} className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-[#1877f2]">{r.title}</h3>
              <p className="mt-2 text-sm text-[#65676b]">{r.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <h2 className="text-2xl font-bold">Everything focused on technology</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-[#050505]">{f.title}</h3>
              <p className="mt-2 text-sm text-[#65676b]">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#dadde1] py-6 text-center text-sm text-[#65676b]">
        &copy; 2026 GlobalTechMedia. All rights reserved.
        <Link href="/privacy" className="ml-3 hover:underline">Privacy</Link>
        <Link href="/terms" className="ml-3 hover:underline">Terms</Link>
      </footer>
    </main>
  );
}