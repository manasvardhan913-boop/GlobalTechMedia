"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { legal } from "@/lib/legal";

export default function TermsGate() {
  const { profile } = useProfile();
  const router = useRouter();
  const [needs, setNeeds] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function check() {
      const supabase = createClient();
      const { data, error } = await supabase.from("profiles").select("terms_accepted_at").eq("id", profile.id).maybeSingle();
      if (!error && data && !data.terms_accepted_at) setNeeds(true);
    }
    check();
  }, [profile.id]);

  async function accept() {
    setError("");
    if (!agreed) return setError("Please tick the box to continue.");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("accept_terms");
    setBusy(false);
    if (error) return setError("Could not save your answer: " + error.message);
    setNeeds(false);
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (!needs) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-[#050505] shadow-xl">
        <h2 className="text-xl font-bold">Before you continue</h2>
        <p className="mt-3 text-sm text-[#3a3b3c]">
          {legal.siteName} has Terms of Use and a Privacy Policy. Please read them and confirm that you agree.
        </p>
        <p className="mt-3 text-sm">
          <Link href="/terms" target="_blank" className="text-[#1877f2] hover:underline">Terms of Use</Link>
          {" - "}
          <Link href="/privacy" target="_blank" className="text-[#1877f2] hover:underline">Privacy Policy</Link>
        </p>
        <label className="mt-4 flex items-start gap-2 text-sm text-[#3a3b3c]">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
          <span>I agree to the Terms of Use and the Privacy Policy, and I am at least {legal.minimumAge} years old.</span>
        </label>
        {error && <p className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="mt-5 flex gap-3">
          <button
            onClick={accept}
            disabled={busy}
            className="rounded-lg bg-[#1877f2] px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Saving..." : "Accept and continue"}
          </button>
          <button onClick={signOut} className="rounded-lg border border-[#ced0d4] px-5 py-2 text-sm text-[#050505] hover:bg-[#f0f2f5]">
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}