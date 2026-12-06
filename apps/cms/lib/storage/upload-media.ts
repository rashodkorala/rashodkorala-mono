import { createClient } from "@/lib/supabase/client"
import { MEDIA_BUCKET, type UploadedMedia } from "@/lib/storage/media"

// Every upload gets a fresh UUID name and is never overwritten, so caches may keep it for a year.
const CACHE_CONTROL_SECONDS = "31536000"

/** Uploads a file from the browser straight to `folder` ("" for the bucket root) in the media bucket. */
export async function uploadMedia(file: File, folder: string): Promise<UploadedMedia> {
  const ext = /\.([A-Za-z0-9]+)$/.exec(file.name)?.[1] ?? "bin"
  const name = `${crypto.randomUUID()}.${ext}`
  const path = folder ? `${folder}/${name}` : name
  // The bucket rejects video/quicktime, so .mov files go up as video/mp4. Storage takes the
  // type from the Blob itself, not from the contentType option.
  const body = file.type === "video/quicktime" ? new Blob([file], { type: "video/mp4" }) : file

  const bucket = createClient().storage.from(MEDIA_BUCKET)
  const { error } = await bucket.upload(path, body, { cacheControl: CACHE_CONTROL_SECONDS })
  if (error) throw new Error(`Failed to upload ${file.name}: ${error.message}`)

  return {
    path,
    publicUrl: bucket.getPublicUrl(path).data.publicUrl,
    kind: file.type.toLowerCase().startsWith("video/") ? "video" : "image",
  }
}
