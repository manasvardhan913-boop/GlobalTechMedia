"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { youtubeId, storagePath, validateImages, uploadProjectImages, MAX_PROJECT_IMAGES } from "@/lib/media";

export default function ProjectMedia({ projectId, isOwner }: { projectId: string; isOwner: boolean }) {
  const { profile } = useProfile();
  const [enabled, setEnabled] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);
  const [play, setPlay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [videoInput, setVideoInput] = useState("");
  const [editingVideo, setEditingVideo] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.from("projects").select("image_urls, demo_video_url").eq("id", projectId).maybeSingle();
    if (error || !data) {
      setEnabled(false);
      return;
    }
    setEnabled(true);
    setImages((data.image_urls ?? []) as string[]);
    setVideo((data.demo_video_url ?? null) as string | null);
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  async function addPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    setError("");
    if (picked.length === 0) return;
    if (images.length + picked.length > MAX_PROJECT_IMAGES) return setError("A project can have up to " + MAX_PROJECT_IMAGES + " photos.");
    const bad = validateImages(picked);
    if (bad) return setError(bad);
    setBusy(true);
    const up = await uploadProjectImages(picked, profile.id);
    if (up.error) {
      setBusy(false);
      return setError("Upload failed: " + up.error);
    }
    const supabase = createClient();
    const { data, error } = await supabase.from("projects").update({ image_urls: [...images, ...up.urls] }).eq("id", projectId).select("id");
    setBusy(false);
    if (error || !data || data.length === 0) {
      await supabase.storage.from("post-images").remove(up.paths);
      return setError("Could not save the photos: " + (error?.message ?? "you are not allowed to edit this project."));
    }
    await load();
  }

  async function removePhoto(url: string) {
    if (!window.confirm("Remove this photo?")) return;
    setError("");
    setBusy(true);
    const supabase = createClient();
    const { data, error } = await supabase.from("projects").update({ image_urls: images.filter((u) => u !== url) }).eq("id", projectId).select("id");
    if (error || !data || data.length === 0) {
      setBusy(false);
      return setError("Could not remove the photo: " + (error?.message ?? "you are not allowed to edit this project."));
    }
    const path = storagePath(url);
    if (path && path.startsWith(profile.id + "/")) await supabase.storage.from("post-images").remove([path]);
    setBusy(false);
    await load();
  }

  async function setVideoLink(value: string | null) {
    setError("");
    let canonical: string | null = null;
    if (value !== null) {
      const id = youtubeId(value);
      if (!id) return setError("Video links must be YouTube links, for example https://www.youtube.com/watch?v=...");
      canonical = "https://www.youtube.com/watch?v=" + id;
    }
    setBusy(true);
    const supabase = createClient();
    const { data, error } = await supabase.from("projects").update({ demo_video_url: canonical }).eq("id", projectId).select("id");
    setBusy(false);
    if (error || !data || data.length === 0) return setError("Could not save the video link: " + (error?.message ?? "you are not allowed to edit this project."));
    setEditingVideo(false);
    setVideoInput("");
    setPlay(false);
    await load();
  }

  if (!enabled) return null;
  const vid = video ? youtubeId(video) : null;
  if (!isOwner && images.length === 0 && !vid) return null;

  return (
    <div className="mt-4">
      {images.length > 0 && (
        <div className={"grid gap-2 " + (images.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {images.map((u, i) => (
            <div key={u} className={"relative " + (images.length === 3 && i === 0 ? "col-span-2" : "")}>
              <button type="button" onClick={() => setLightbox(u)} className="block w-full" aria-label="Enlarge photo">
                <img src={u} alt={"Project photo " + (i + 1)} loading="lazy" className="h-56 w-full rounded-lg object-cover" />
              </button>
              {isOwner && (
                <button type="button" disabled={busy} onClick={() => removePhoto(u)} className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white disabled:opacity-50">
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {vid && !play && (
        <button type="button" onClick={() => setPlay(true)} className="mt-3 flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-lg bg-[#0b1020] text-sm text-gray-300 hover:bg-white/10">
          <span className="text-3xl">&#9658;</span>
          <span>Play demo video</span>
          <span className="text-xs text-gray-500">Loads from YouTube when you click</span>
        </button>
      )}
      {vid && play && (
        <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg">
          <iframe
            src={"https://www.youtube-nocookie.com/embed/" + vid + "?autoplay=1"}
            title="Project demo video"
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      )}

      {isOwner && (
        <div className="mt-3 space-y-3 rounded-lg border border-white/10 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Project media (only you see these controls)</p>
          <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={addPhotos} className="hidden" />
          <div className="flex flex-wrap items-center gap-3">
            {images.length < MAX_PROJECT_IMAGES && (
              <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="rounded-lg border border-white/20 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/5 disabled:opacity-50">
                {busy ? "Working..." : "Add photos (" + images.length + " of " + MAX_PROJECT_IMAGES + ")"}
              </button>
            )}
            <span className="text-xs text-gray-500">JPG, PNG or WebP, up to 5 MB each. Only upload photos you own or have permission to use. They are visible to anyone with the link.</span>
          </div>
          {(!vid || editingVideo) && (
            <div className="flex flex-wrap gap-2">
              <input value={videoInput} onChange={(e) => setVideoInput(e.target.value)} placeholder="YouTube demo video link" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0b1020] px-3 py-1.5 text-sm text-white outline-none focus:border-violet-400" />
              <button type="button" disabled={busy} onClick={() => setVideoLink(videoInput)} className="rounded-lg bg-[#1877f2] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Save video</button>
            </div>
          )}
          {vid && !editingVideo && (
            <div className="flex gap-4 text-sm">
              <button type="button" onClick={() => setEditingVideo(true)} className="text-[#1877f2] hover:underline">Change video</button>
              <button type="button" disabled={busy} onClick={() => setVideoLink(null)} className="text-red-300 hover:text-red-200">Remove video</button>
            </div>
          )}
          {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        </div>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setLightbox(null)} role="dialog" aria-label="Photo">
          <img src={lightbox} alt="" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </div>
  );
}