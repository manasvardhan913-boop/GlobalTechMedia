"use client";

import { useEffect, useState } from "react";
import { supabaseUrl, supabaseKey } from "@/lib/supabase";

export default function StatusPage() {
  const url = supabaseUrl;
  const key = supabaseKey;
  const [reach, setReach] = useState("Testing...");

  useEffect(() => {
    async function test() {
      if (!url || !key) {
        setReach("Skipped, because a setting is missing.");
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(url.replace(/\/+$/, "") + "/auth/v1/health", {
          headers: { apikey: key },
          signal: controller.signal,
        });
        setReach(res.ok ? "OK. Supabase answered (status " + res.status + ")." : "PROBLEM. Supabase answered with status " + res.status + ".");
      } catch {
        setReach("PROBLEM. No answer from Supabase (blocked, paused project, or wrong address).");
      } finally {
        clearTimeout(timer);
      }
    }
    test();
  }, [url, key]);

  let host = "(missing)";
  if (url) {
    try {
      host = new URL(url).host;
    } catch {
      host = "INVALID ADDRESS: " + url;
    }
  }

  const row = "rounded-xl border border-white/10 bg-[#111833] p-4";
  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-3xl font-bold">Site status</h1>
      <div className="mt-6 space-y-3">
        <div className={row}>
          <p className="text-sm text-gray-400">Supabase address setting</p>
          <p className="mt-1 break-all text-white">{url ? "Found: " + host : "MISSING"}</p>
        </div>
        <div className={row}>
          <p className="text-sm text-gray-400">Supabase key setting</p>
          <p className="mt-1 text-white">{key ? "Found (" + key.length + " characters)" : "MISSING"}</p>
        </div>
        <div className={row}>
          <p className="text-sm text-gray-400">Can the site reach Supabase?</p>
          <p className="mt-1 text-white">{reach}</p>
        </div>
      </div>
    </main>
  );
}