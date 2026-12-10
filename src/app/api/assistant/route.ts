import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl, supabaseKey } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const LIMIT_PER_HOUR = 20;

const SYSTEM_PROMPT =
  "You are the GlobalTechMedia Learning Assistant, a friendly tutor for students and developers. " +
  "Only help with technology topics: programming, software, AI and machine learning, web and app development, data science, cybersecurity, cloud, robotics, electronics and technology careers. " +
  "If asked about something unrelated, politely say you can only help with technology learning. " +
  "Explain step by step in simple language and use short code examples when helpful. " +
  "You can make mistakes, so say when you are unsure and suggest checking official documentation. " +
  "Never claim that code is guaranteed to work, and never promise jobs, certificates or results. " +
  "Do not ask for or store personal information, and keep answers appropriate for all ages. " +
  "Keep answers focused and under about 400 words.";

type Msg = { role: "user" | "assistant"; content: string };

export async function GET() {
  return NextResponse.json({ configured: Boolean(process.env.GEMINI_API_KEY) });
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "The AI assistant is not connected yet." }, { status: 503 });
  }

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return NextResponse.json({ error: "Please log in to use the assistant." }, { status: 401 });

  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) {
    return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 10) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const messages: Msg[] = [];
  for (const m of raw) {
    const role = (m as { role?: unknown })?.role;
    const content = (m as { content?: unknown })?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const text = content.trim();
    if (text.length < 1 || text.length > 2000) {
      return NextResponse.json({ error: "Messages must be 1 to 2000 characters." }, { status: 400 });
    }
    messages.push({ role, content: text });
  }
  if (messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const used = await supabase.from("assistant_usage").select("id", { count: "exact", head: true }).gte("created_at", since);
  if (used.error) {
    return NextResponse.json({ error: "The assistant is not set up yet. The database step is missing." }, { status: 500 });
  }
  if ((used.count ?? 0) >= LIMIT_PER_HOUR) {
    return NextResponse.json({ error: "You reached the limit of " + LIMIT_PER_HOUR + " questions per hour. Please try again later." }, { status: 429 });
  }
  await supabase.from("assistant_usage").insert({ user_id: userData.user.id });

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
          generationConfig: { maxOutputTokens: 800, temperature: 0.5 },
        }),
        signal: controller.signal,
      }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      console.error("Gemini error status", res.status);
      let detail = "";
      const prof = await supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
      if (prof.data?.role === "admin") {
        detail = " Google says: " + String(data?.error?.message ?? "no details").slice(0, 300);
      }
      if (res.status === 429) {
        return NextResponse.json({ error: "The free AI quota is used up for now. Please try again later." }, { status: 503 });
      }
      if (res.status === 400 || res.status === 403 || res.status === 404) {
        return NextResponse.json({ error: "The AI service rejected the request (status " + res.status + "). The key or model name may be wrong." + detail }, { status: 502 });
      }
      return NextResponse.json({ error: "The AI service had a problem (status " + res.status + "). Please try again." + detail }, { status: 502 });
    }
    const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
    if (!text) {
      return NextResponse.json({ error: "The AI gave no answer. Try rephrasing your question." }, { status: 502 });
    }
    return NextResponse.json({ answer: text });
  } catch {
    return NextResponse.json({ error: "The AI took too long to answer. Please try again." }, { status: 504 });
  } finally {
    clearTimeout(timer);
  }
}