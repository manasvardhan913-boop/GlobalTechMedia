"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import Logo from "@/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push("/dashboard");
  }

  const input =
    "w-full rounded-lg border border-[#dddfe2] bg-white px-4 py-3 text-[#1c1e21] outline-none placeholder:text-[#8a8d91] focus:border-[#1877f2]";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f0f2f5] px-4 py-10 gtm-auth">
      <Link href="/" aria-label="GlobalTechMedia home"><Logo size={48} textClass="text-4xl" /></Link>
      <p className="mt-2 text-center text-[#1c1e21]">Log in to continue to your technology network.</p>

      <div className="mt-6 w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Email address" className={input} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Password" className={input} />
          {error && <p className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#1877f2] py-3 text-lg font-semibold text-white hover:bg-[#166fe5] disabled:opacity-50">
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>
        <div className="my-4 border-t border-[#dadde1]" />
        <Link href="/signup" className="mx-auto block w-fit rounded-lg bg-[#42b72a] px-5 py-3 font-semibold text-white hover:bg-[#36a420]">
          Create new account
        </Link>
      </div>
    </main>
  );
}