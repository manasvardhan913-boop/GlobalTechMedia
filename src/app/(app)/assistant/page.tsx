"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";

type Msg = { role: "user" | "assistant"; content: string };

const starters = [
  "Explain what an API is, like I am a beginner.",
  "What is the difference between a list and a dictionary in Python?",
  "Suggest 3 practice projects for learning web development.",
  "What does a TypeError mean in JavaScript?",
];

export default function AssistantPage() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch("/api/assistant")
      .then((r) => r.json())
      .then((d) => setConfigured(Boolean(d.configured)))
      .catch(() => setConfigured(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function send(raw: string) {
    const question = raw.trim();
    setError("");
    if (question.length < 1 || question.length > 2000) return setError("Questions must be 1 to 2000 characters.");
    const next: Msg[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setText("");
    setSending(true);
    try {
      const supabase = createClient();
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token;
      if (!token) {
        setSending(false);
        return setError("Please log in again.");
      }
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Please try again.");
      } else {
        setMessages([...next, { role: "assistant", content: data.answer }]);
      }
    } catch {
      setError("Could not reach the assistant. Check your connection and try again.");
    }
    setSending(false);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold">AI Learning Assistant</h1>
      <p className="mt-1 text-sm text-gray-400">Ask about programming, technology concepts, errors and practice projects.</p>

      <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
        Answers are written by AI and can be wrong. Check important details in official documentation. Your questions are sent to Google&apos;s Gemini service, so never share passwords or private information.
      </p>

      {configured === false && (
        <p className="mt-4 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">
          The AI assistant is not connected yet. The site owner needs to add the AI key. Until then, use the Learning &amp; Roadmaps page.
        </p>
      )}

      {configured && (
        <>
          <div className="mt-4 max-h-[55vh] min-h-[200px] space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-[#111833] p-4">
            {messages.length === 0 && (
              <div>
                <p className="text-sm text-gray-400">Try one of these:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {starters.map((s) => (
                    <button key={s} onClick={() => send(s)} disabled={sending} className="rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-xs text-violet-200 hover:bg-violet-400/20 disabled:opacity-50">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
                <div className={"inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-left text-sm " + (m.role === "user" ? "bg-violet-500/30 text-white" : "bg-[#0b1020] text-gray-200")}>
                  {m.content}
                </div>
                {m.role === "assistant" && <p className="mt-0.5 text-[11px] text-gray-500">AI-generated, may contain mistakes</p>}
              </div>
            ))}
            {sending && <p className="text-sm text-gray-400">Thinking...</p>}
            <div ref={bottomRef} />
          </div>

          {error && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              placeholder="Ask a technology question..."
              className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
            />
            <button type="submit" disabled={sending} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
              Ask
            </button>
          </form>
          <p className="mt-2 text-xs text-gray-500">Limit: 20 questions per hour per member.</p>
        </>
      )}
      {configured === null && <p className="mt-4 text-gray-400">Loading...</p>}
    </div>
  );
}