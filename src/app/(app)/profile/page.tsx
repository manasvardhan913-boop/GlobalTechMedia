"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

export default function ProfilePage() {
  const { profile, email, setProfile } = useProfile();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    const name = fullName.trim();
    const user = username.trim().toLowerCase();
    const bioText = bio.trim();

    if (name.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (user && !/^[a-z0-9_]{3,20}$/.test(user)) {
      setError("Username must be 3 to 20 characters: lowercase letters, numbers and underscores only.");
      return;
    }
    if (bioText.length > 300) {
      setError("Bio must be 300 characters or fewer.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name, username: user || null, bio: bioText || null })
      .eq("id", profile.id);
    setSaving(false);

    if (error) {
      setError(error.code === "23505" ? "That username is already taken." : error.message);
      return;
    }
    setProfile({ ...profile, full_name: name, username: user || null, bio: bioText || null });
    setMessage("Profile saved.");
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold">Your profile</h1>
      <p className="mt-1 text-sm text-gray-400">Signed in as {email}</p>

      <form onSubmit={handleSave} className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-[#111833] p-6">
        <div>
          <label className="mb-1 block text-sm text-gray-300">Full name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-300">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="for example: alex_dev"
            className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-300">Bio ({bio.length}/300)</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            placeholder="Tell the community what you are learning or building."
            className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
          />
        </div>

        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        {message && <p className="rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{message}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-2.5 font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </div>
  );
}