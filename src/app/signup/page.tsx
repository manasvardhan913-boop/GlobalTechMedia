"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import Logo from "@/components/Logo";
import { legal } from "@/lib/legal";

const roles = [
  { value: "student", label: "Student" },
  { value: "developer", label: "Developer" },
  { value: "company", label: "Company" },
  { value: "college", label: "College" },
  { value: "mentor", label: "Mentor / Professional" },
];

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [inviteCode, setInviteCode] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    const code = inviteCode.trim().toUpperCase();
    if (code.length < 6) {
      setError("Please enter the invite code you were given.");
      return;
    }
    if (!agreed) {
      setError("Please agree to the Terms of Use and the Privacy Policy to continue.");
      return;
    }
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim(), role, accepted_terms: true, invite_code: code } },
    });
    setLoading(false);

    if (error) {
      if (/database error/i.test(error.message) || /invite/i.test(error.message)) {
        setError("Could not create the account. Please check your invite code. It may be wrong, switched off or used up.");
      } else {
        setError(error.message);
      }
      return;
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setError("An account with this email already exists. Please log in instead.");
      return;
    }
    if (data.session) {
      router.push("/dashboard");
    } else {
      setMessage("Account created. Check your email to confirm your address, then log in.");
    }
  }

  const input =
    "w-full rounded-lg border border-[#dddfe2] bg-white px-4 py-3 text-[#1c1e21] outline-none placeholder:text-[#8a8d91] focus:border-[#1877f2]";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f0f2f5] px-4 py-10 gtm-auth">
      <Link href="/" aria-label="GlobalTechMedia home"><Logo size={48} textClass="text-4xl" /></Link>

      <div className="mt-6 w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
        <h1 className="text-2xl font-bold text-[#1c1e21]">Create a new account</h1>
        <p className="text-sm text-[#65676b]">
          GlobalTechMedia is invite-only while we are in early testing. Enter the code you were given.
        </p>
        <div className="my-3 border-t border-[#dadde1]" />

        <form onSubmit={handleSubmit} className="space-y-3">
          <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="Invite code" className={input} autoComplete="off" />
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className={input} />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Email address" className={input} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="New password (at least 8 characters)" className={input} />
          <div>
            <label className="mb-1 block text-sm text-[#65676b]">I am a</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={input}>
              {roles.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <label className="flex items-start gap-2 text-sm text-[#65676b]">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
            <span>
              I agree to the <Link href="/terms" target="_blank" className="text-[#1877f2] hover:underline">Terms of Use</Link> and the{" "}
              <Link href="/privacy" target="_blank" className="text-[#1877f2] hover:underline">Privacy Policy</Link>, and I am at least {legal.minimumAge} years old.
            </span>
          </label>
          {error && <p className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700">{error}</p>}
          {message && <p className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-800">{message}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#42b72a] py-3 text-lg font-semibold text-white hover:bg-[#36a420] disabled:opacity-50">
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-[#1877f2] hover:underline">Already have an account?</Link>
        </p>
      </div>
    </main>
  );
}