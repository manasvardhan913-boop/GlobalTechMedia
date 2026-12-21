"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { tracks } from "@/lib/roadmaps";
import { quizzes } from "@/lib/quizzes";

type Item = { q: string; why: string; module: string; options: { text: string; correct: boolean }[] };

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function QuizPage() {
  const params = useParams();
  const slug = String(params.slug);
  const { profile } = useProfile();
  const track = tracks.find((t) => t.slug === slug) ?? null;
  const questions = quizzes[slug] ?? null;

  const [items, setItems] = useState<Item[] | null>(null);
  const [picked, setPicked] = useState<(number | null)[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [saveNote, setSaveNote] = useState("");
  const [best, setBest] = useState<{ score: number; total: number } | null>(null);
  const [attempts, setAttempts] = useState(0);

  const loadHistory = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.from("quiz_attempts").select("score, total").eq("user_id", profile.id).eq("track", slug).limit(200);
    if (error) {
      setSaveNote("Your scores cannot be saved yet, but you can still take the quiz.");
      return;
    }
    const rows = (data ?? []) as { score: number; total: number }[];
    setAttempts(rows.length);
    let b: { score: number; total: number } | null = null;
    for (const r of rows) if (!b || r.score / r.total > b.score / b.total) b = r;
    setBest(b);
  }, [profile.id, slug]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  if (!track || !questions) {
    return (
      <div>
        <p className="text-gray-300">This quiz does not exist.</p>
        <Link href="/learning/quiz" className="mt-3 inline-block text-violet-400 hover:underline">See all quizzes</Link>
      </div>
    );
  }

  function start() {
    if (!questions) return;
    const built: Item[] = shuffle(questions).map((q) => ({
      q: q.q,
      why: q.why,
      module: q.module,
      options: shuffle(q.options.map((text, i) => ({ text, correct: i === q.answer }))),
    }));
    setItems(built);
    setPicked(new Array(built.length).fill(null));
    setSubmitted(false);
    setError("");
    setSaveNote("");
    window.scrollTo({ top: 0 });
  }

  const score =
    submitted && items
      ? items.reduce((sum, it, i) => sum + (picked[i] !== null && it.options[picked[i] as number].correct ? 1 : 0), 0)
      : 0;

  async function submit() {
    if (!items) return;
    if (picked.some((p) => p === null)) return setError("Please answer every question before you finish.");
    setError("");
    const total = items.length;
    const result = items.reduce((sum, it, i) => sum + (it.options[picked[i] as number].correct ? 1 : 0), 0);
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    const supabase = createClient();
    const { error } = await supabase.from("quiz_attempts").insert({ user_id: profile.id, track: slug, score: result, total });
    if (error) {
      setSaveNote("Your score could not be saved: " + error.message);
    } else {
      setSaveNote("Your score was saved.");
      await loadHistory();
    }
  }

  const total = items ? items.length : questions.length;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const verdict = pct >= 80 ? "Strong result. You know this material well." : pct >= 50 ? "A good start. Review the topics below and try again." : "Keep practicing. The roadmap will help, and you can retake this quiz any time.";
  const reviewModules = items
    ? Array.from(new Set(items.filter((it, i) => picked[i] !== null && !it.options[picked[i] as number].correct).map((it) => it.module)))
    : [];

  return (
    <div className="max-w-3xl">
      <Link href="/learning/quiz" className="text-sm text-gray-400 hover:text-white">&larr; All skill quizzes</Link>
      <h1 className="mt-3 text-3xl font-bold">{track.title} quiz</h1>
      <p className="mt-1 text-sm text-gray-400">
        {questions.length} questions covering beginner, intermediate and advanced ideas. This is a self-check, not a certificate or a guarantee of skill.
      </p>

      {!items && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-6">
          <p className="text-sm text-gray-300">No time limit. Questions and answers are shuffled each time, and you can retake the quiz as often as you like.</p>
          {best && (
            <p className="mt-3 text-sm text-gray-300">
              Your best score: <span className="font-semibold text-[#1877f2]">{best.score} of {best.total}</span> in {attempts} attempt{attempts === 1 ? "" : "s"}.
            </p>
          )}
          {saveNote && <p className="mt-3 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">{saveNote}</p>}
          <button onClick={start} className="mt-5 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-2.5 font-semibold text-white hover:opacity-90">
            {best ? "Take it again" : "Start the quiz"}
          </button>
        </div>
      )}

      {items && submitted && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-6">
          <p className="text-sm text-gray-400">Your score</p>
          <p className="mt-1 text-4xl font-bold text-white">{score} of {total} <span className="text-lg font-medium text-gray-400">({pct}%)</span></p>
          <p className="mt-2 text-sm text-gray-300">{verdict}</p>
          {saveNote && <p className="mt-3 text-xs text-gray-400">{saveNote}</p>}
          {reviewModules.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-white">Topics to review</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-gray-300">
                {reviewModules.map((m) => (
                  <li key={m}>{track.modules.find((x) => x.key === m)?.title ?? m}</li>
                ))}
              </ul>
              <Link href="/learning" className="mt-2 inline-block text-sm text-[#1877f2] hover:underline">Open the roadmap</Link>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={start} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90">Retake the quiz</button>
            <Link href="/learning/quiz" className="rounded-lg border border-white/20 px-5 py-2 text-sm text-gray-200 hover:bg-white/5">All quizzes</Link>
          </div>
        </div>
      )}

      {items && (
        <div className="mt-6 space-y-5">
          {items.map((it, qi) => {
            const chosen = picked[qi];
            const gotIt = submitted && chosen !== null && it.options[chosen].correct;
            return (
              <div key={qi} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
                <p className="text-xs font-medium text-gray-400">Question {qi + 1} of {items.length}</p>
                <p className="mt-1 font-medium text-white">{it.q}</p>
                <div className="mt-3 space-y-2">
                  {it.options.map((o, oi) => {
                    const isChosen = chosen === oi;
                    let style: React.CSSProperties | undefined;
                    let cls = "w-full rounded-lg border px-4 py-2.5 text-left text-sm ";
                    if (submitted) {
                      if (o.correct) {
                        style = { borderColor: "#16a34a", background: "rgba(22,163,74,0.14)" };
                        cls += "text-white";
                      } else if (isChosen) {
                        style = { borderColor: "#dc2626", background: "rgba(220,38,38,0.12)" };
                        cls += "text-white";
                      } else {
                        cls += "border-white/10 text-gray-400";
                      }
                    } else {
                      cls += isChosen ? "border-[#1877f2] bg-[#e7f3ff] text-white" : "border-white/10 bg-[#0b1020] text-gray-200 hover:bg-white/10";
                    }
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={submitted}
                        onClick={() => setPicked(picked.map((p, i) => (i === qi ? oi : p)))}
                        className={cls}
                        style={style}
                      >
                        {o.text}
                        {submitted && o.correct && <span className="ml-2 text-xs font-semibold text-green-600">Correct answer</span>}
                        {submitted && isChosen && !o.correct && <span className="ml-2 text-xs font-semibold text-red-600">Your answer</span>}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p className="mt-3 text-sm text-gray-300">
                    <span className="font-semibold">{gotIt ? "Right. " : "Not quite. "}</span>
                    {it.why}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {items && !submitted && (
        <div className="mt-6">
          {error && <p className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <button onClick={submit} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-2.5 font-semibold text-white hover:opacity-90">
            Finish and see my score
          </button>
          <span className="ml-3 text-sm text-gray-400">{picked.filter((p) => p !== null).length} of {items.length} answered</span>
        </div>
      )}
    </div>
  );
}