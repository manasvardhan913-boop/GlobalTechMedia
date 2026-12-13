const roles = [
  { title: "Students", text: "Learn with roadmaps, showcase projects, join challenges and discover genuine opportunities." },
  { title: "Developers", text: "Share tutorials, publish your portfolio and collaborate on real projects." },
  { title: "Companies", text: "Share innovations, publish challenges and discover capable talent." },
  { title: "Colleges", text: "Connect your students with technology companies and innovation programs." },
  { title: "Mentors", text: "Guide learners, review projects and share your expertise." },
];

const features = [
  { title: "Tech Feed", text: "A technology-only feed focused on learning, not endless scrolling." },
  { title: "Project Showcase", text: "Publish your projects and find teammates to build with." },
  { title: "Company Challenges", text: "Solve real-world problems posted by technology companies." },
  { title: "Hackathons & Events", text: "Discover competitions, workshops and conferences." },
  { title: "Jobs & Internships", text: "Find technology careers with clearly labeled listings." },
  { title: "Learning Roadmaps", text: "Structured paths from beginner to advanced in every major technology." },
];

export default function Home() {
  return (
    <main>
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b1020]/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="#" className="text-xl font-bold tracking-tight">
            Global<span className="text-violet-400">TechMedia</span>
          </a>
          <div className="hidden gap-8 text-sm text-gray-300 md:flex">
            <a href="#roles" className="hover:text-white">Who it&apos;s for</a>
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#mission" className="hover:text-white">Mission</a>
          </div>
          <div className="flex gap-3 text-sm">
            <a href="/login" className="rounded-lg px-4 py-2 text-gray-300 hover:text-white">Log in</a>
            <a href="/signup" className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 font-medium text-white hover:opacity-90">Join now</a>
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-24 text-center md:py-32">
        <p className="mb-4 inline-block rounded-full border border-violet-400/30 bg-violet-400/10 px-4 py-1 text-xs font-medium text-violet-300">
          A Global Technology Media &amp; Innovation Network
        </p>
        <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
          Discover Technology.
          <br />
          <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">Build Innovation.</span>
          <br />
          Connect Opportunities.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-400">
          One place where students, developers, companies and colleges learn, build projects, collaborate and find real opportunities in technology.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a href="/signup" className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-8 py-3 font-semibold text-white hover:opacity-90">Get started free</a>
          <a href="#features" className="rounded-lg border border-white/20 px-8 py-3 font-semibold text-gray-200 hover:bg-white/5">Explore features</a>
        </div>
      </section>

      <section id="roles" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold">Built for the whole technology community</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-gray-400">Every account type gets its own experience.</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <div key={role.title} className="rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:border-violet-400/40">
              <h3 className="text-lg font-semibold text-white">{role.title}</h3>
              <p className="mt-2 text-sm text-gray-400">{role.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold">Everything focused on technology</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-2xl border border-white/10 bg-[#111833] p-6">
              <h3 className="text-lg font-semibold text-blue-300">{feature.title}</h3>
              <p className="mt-2 text-sm text-gray-400">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="mission" className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2 className="text-3xl font-bold">Our mission</h2>
        <p className="mt-4 text-lg text-gray-400">
          Connect technology, knowledge, talent and opportunities, so that learning leads to projects, projects lead to collaboration, and collaboration leads to real careers.
        </p>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-sm text-gray-500">
        &copy; 2026 GlobalTechMedia. All rights reserved. <a href="/privacy" className="ml-3 hover:text-white">Privacy</a> <a href="/terms" className="ml-3 hover:text-white">Terms</a>
      </footer>
    </main>
  );
}