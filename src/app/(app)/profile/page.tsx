"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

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

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");
  const [uploading, setUploading] = useState(false);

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
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {uploading ? "Working..." : profile.avatar_url ? "Change photo" : "Upload photo"}
            </button>
            {profile.avatar_url && (
              <button type="button" onClick={removePhoto} disabled={uploading} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5 disabled:opacity-50">
                Remove
              </button>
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

        {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        {message && <p className="rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{message}</p>}

        <button type="submit" disabled={saving} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-2.5 font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </div>
  );
}