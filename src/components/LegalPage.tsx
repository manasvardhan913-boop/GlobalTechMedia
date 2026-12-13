import Link from "next/link";
import { legal } from "@/lib/legal";

export type Section = { title: string; paragraphs: string[] };

export default function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/" className="text-sm text-gray-400 hover:text-white">&larr; Back to {legal.siteName}</Link>
      <h1 className="mt-4 text-3xl font-bold">{title}</h1>
      <p className="mt-1 text-xs text-gray-500">Last updated: {legal.lastUpdated}</p>
      {!legal.reviewedByLawyer && (
        <p className="mt-4 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">
          This is a draft and has not yet been reviewed by a lawyer.
        </p>
      )}
      <p className="mt-6 text-gray-300">{intro}</p>
      {sections.map((s, i) => (
        <section key={s.title} className="mt-8">
          <h2 className="text-xl font-semibold text-white">{i + 1}. {s.title}</h2>
          {s.paragraphs.map((p, j) => (
            <p key={j} className="mt-2 text-sm leading-relaxed text-gray-300">{p}</p>
          ))}
        </section>
      ))}
    </main>
  );
}