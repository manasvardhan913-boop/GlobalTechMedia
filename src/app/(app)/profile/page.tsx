"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

const levels = [
  { value: "", label: "Prefer not to say" },
  { value: "high_school", label: "High school" },
  { value: "diploma", label: "Diploma" },
  { value: "bachelors", label: "Bachelor's degree" },
  { value: "masters", label: "Master's degree" },
  { value: "phd", label: "PhD" },
  { value: "self_taught", label: "Self-taught" },
  { value: "other", label: "Other" },
];

function storagePath(url: string | null) {
  if (!url) return null;
  const marker = "/avatars/";
  const i = url.indexOf(marker);
  return i === -1 ? null : url.slice(i + marker.length);
}

export default function ProfilePage() {
  const { profile, email, setProfile } = useProfile();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [extrasEnabled, setExtrasEnabled] = useState(false);
  const [headline, setHeadline] = useState("");
  const [skills, setSkills] = useState("");
  const [level, setLevel] = useState("");
  const [institution, setInstitution] = useState("");
  const [github, setGithub] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [portfolio, setPortfolio] = useState("");

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    async function loadExtras() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("profiles")
        .select("headline, skills, education_level, institution, github_url, linkedin_url, portfolio_url")
        .eq("id", profile.id)
        .maybeSingle();
      if (error || !data) return;
      setExtrasEnabled(true);
      setHeadline(data.headline ?? "");
      setSkills(((data.skills ?? []) as string[]).join(", "));
      setLevel(data.education_level ?? "");
      setInstitution(data.institution ?? "");
      setGithub(data.github_url ?? "");
      setLinkedin(data.linkedin_url ?? "");
      setPortfolio(data.portfolio_url ?? "");
    }
    loadExtras();
  }, [profile.id]);

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setPhotoError("");
    setPhotoMessage("");
    if (!file) return;
    if (!allowedTypes.includes(file.type)) return setPhotoError("Please choose a JPG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return setPhotoError("The image must be 2 MB or smaller.");

    setUploading(true);
    const supabase = createClient();
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = profile.id + "/avatar-" + Date.now() + "." + ext;
    const up = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) {
      setUploading(false);
      return setPhotoError("Upload failed: " + up.error.message);
    }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const { error } = await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", profile.id);
    if (error) {
      await supabase.storage.from("avatars").remove([path]);
      setUploading(false);
      return setPhotoError("Could not save the photo: " + error.message);
    }
    const old = storagePath(profile.avatar_url);
    if (old) await supabase.storage.from("avatars").remove([old]);
    setProfile({ ...profile, avatar_url: data.publicUrl });
    setUploading(false);
    setPhotoMessage("Photo updated.");
  }

  async function removePhoto() {
    setPhotoError("");
    setPhotoMessage("");
    if (!window.confirm("Remove your profile photo?")) return;
    setUploading(true);
    const supabase = createClient();
    const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", profile.id);
    if (error) {
      setUploading(false);
      return setPhotoError("Could not remove the photo: " + error.message);
    }
    const old = storagePath(profile.avatar_url);
    if (old) await supabase.storage.from("avatars").remove([old]);
    setProfile({ ...profile, avatar_url: null });
    setUploading(false);
    setPhotoMessage("Photo removed.");
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    const name = fullName.trim();
    const user = username.trim().toLowerCase();
    const bioText = bio.trim();
    if (name.length < 2) return setError("Please enter your full name.");
    if (user && !/^[a-z0-9_]{3,20}$/.test(user)) return setError("Username must be 3 to 20 characters: lowercase letters, numbers and underscores only.");
    if (bioText.length > 300) return setError("Bio must be 300 characters or fewer.");

    const head = headline.trim();
    const inst = institution.trim();
    const gh = github.trim();
    const li = linkedin.trim();
    const pf = portfolio.trim();
    const seen = new Set<string>();
    const skillList: string[] = [];
    for (const raw of skills.split(",")) {
      const s = raw.trim();
      if (s && !seen.has(s.toLowerCase())) {
        seen.add(s.toLowerCase());
        skillList.push(s);
      }
    }
    if (extrasEnabled) {
      if (head.length > 100) return setError("The headline must be 100 characters or fewer.");
      if (skillList.length > 15) return setError("Please list at most 15 skills.");
      if (skillList.some((s) => s.length > 30)) return setError("Each skill must be 30 characters or fewer.");
      if (inst.length > 100) return setError("The institution must be 100 characters or fewer.");
      if (gh && !/^https:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+(\/.*)?$/i.test(gh)) return setError("The GitHub link must look like https://github.com/yourname");
      if (li && !/^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/.+$/i.test(li)) return setError("The LinkedIn link must look like https://www.linkedin.com/in/yourname");
      if (pf) {
        if (pf.length > 200 || !/^https:\/\/\S+$/i.test(pf)) return setError("The portfolio link must start with https:// and be 200 characters or fewer.");
        try {
          new URL(pf);
        } catch {
          return setError("The portfolio link is not a valid web address.");
        }
      }
    }

    setSaving(true);
    const supabase = createClient();
    const base = await supabase.from("profiles").update({ full_name: name, username: user || null, bio: bioText || null }).eq("id", profile.id);
    if (base.error) {
      setSaving(false);
      return setError(base.error.code === "23505" ? "That username is already taken." : base.error.message);
    }
    if (extrasEnabled) {
      const ex = await supabase
        .from("profiles")
        .update({
          headline: head || null,
          skills: skillList,
          education_level: level || null,
          institution: inst || null,
          github_url: gh || null,
          linkedin_url: li || null,
          portfolio_url: pf || null,
        })
        .eq("id", profile.id);
      if (ex.error) {
        setSaving(false);
        setProfile({ ...profile, full_name: name, username: user || null, bio: bioText || null });
        return setError("Your basic details were saved, but the skills and links could not be saved: " + ex.error.message);
      }
      setSkills(skillList.join(", "));
    }
    setSaving(false);
    setProfile({ ...profile, full_name: name, username: user || null, bio: bioText || null });
    setMessage("Profile saved.");
  }

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold">Your profile</h1>
      <a href={"/members/" + profile.id} className="mt-1 inline-block text-sm text-[#1877f2] hover:underline">View my public profile</a>
      <p className="mt-1 text-sm text-gray-400">Signed in as {email}</p>

      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-white/10 bg-[#111833] p-6">
        {profile.avatar_url ? (
          <img src={profile.avatar_url} alt="Your profile photo" className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-violet-500/30 text-2xl font-semibold text-violet-200">
            {(profile.full_name || email || "?").charAt(0).toUpperCase()}
          </span>
        )}
        <div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="hidden" />
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
              {uploading ? "Working..." : profile.avatar_url ? "Change photo" : "Upload photo"}
            </button>
            {profile.avatar_url && (
              <button type="button" onClick={removePhoto} disabled={uploading} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5 disabled:opacity-50">Remove</button>
            )}
          </div>
          <p className="mt-2 text-xs text-gray-500">JPG, PNG or WebP, up to 2 MB. Your photo is visible to other members.</p>
        </div>
      </div>
      {photoError && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{photoError}</p>}
      {photoMessage && <p className="mt-3 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{photoMessage}</p>}

      <form onSubmit={handleSave} className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-[#111833] p-6">
        <div>
          <label className="mb-1 block text-sm text-gray-300">Full name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={input} />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-300">Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="for example: alex_dev" className={input} />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-300">Bio ({bio.length}/300)</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} placeholder="Tell the community what you are learning or building." className={input} />
        </div>

        {extrasEnabled ? (
          <>
            <div className="border-t border-white/10 pt-4">
              <h2 className="font-semibold text-white">Skills and portfolio</h2>
              <p className="mt-1 text-xs text-gray-400">Everything below is optional and visible to other logged-in members. Do not add private contact details.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-300">Headline ({headline.length}/100)</label>
              <input value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={100} placeholder="for example: 2nd-year student learning web development" className={input} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-300">Skills (separated by commas, up to 15)</label>
              <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Python, React, SQL, Git" className={input} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm text-gray-300">Education level</label>
                <select value={level} onChange={(e) => setLevel(e.target.value)} className={input}>
                  {levels.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-300">College or institution</label>
                <input value={institution} onChange={(e) => setInstitution(e.target.value)} maxLength={100} placeholder="Optional" className={input} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-300">GitHub</label>
              <input value={github} onChange={(e) => setGithub(e.target.value)} placeholder="https://github.com/yourname" className={input} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-300">LinkedIn</label>
              <input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://www.linkedin.com/in/yourname" className={input} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-300">Portfolio or website</label>
              <input value={portfolio} onChange={(e) => setPortfolio(e.target.value)} placeholder="https://yourname.dev" className={input} />
            </div>
          </>
        ) : (
          <p className="rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">Skills and portfolio links are not available yet.</p>
        )}

        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        {message && <p className="rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{message}</p>}

        <button type="submit" disabled={saving} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-2.5 font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </div>
  );
}