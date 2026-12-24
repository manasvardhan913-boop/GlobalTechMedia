import { createClient } from "@/lib/supabase";

export const imageTypes = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PROJECT_IMAGES = 4;

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")) id = u.pathname.split("/")[2];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function storagePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = "/post-images/";
  const i = url.indexOf(marker);
  return i === -1 ? null : url.slice(i + marker.length);
}

export function validateImages(files: File[]): string {
  if (files.length > MAX_PROJECT_IMAGES) return "A project can have up to " + MAX_PROJECT_IMAGES + " photos.";
  for (const f of files) {
    if (!imageTypes.includes(f.type)) return "Please choose JPG, PNG or WebP photos only.";
    if (f.size > MAX_IMAGE_BYTES) return "Each photo must be 5 MB or smaller.";
  }
  return "";
}

export async function uploadProjectImages(files: File[], userId: string): Promise<{ urls: string[]; paths: string[]; error: string }> {
  const supabase = createClient();
  const urls: string[] = [];
  const paths: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
    const path = userId + "/proj-" + Date.now() + "-" + i + "." + ext;
    const up = await supabase.storage.from("post-images").upload(path, f, { contentType: f.type, upsert: false });
    if (up.error) {
      if (paths.length > 0) await supabase.storage.from("post-images").remove(paths);
      return { urls: [], paths: [], error: up.error.message };
    }
    paths.push(path);
    urls.push(supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl);
  }
  return { urls, paths, error: "" };
}