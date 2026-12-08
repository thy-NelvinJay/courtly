"use client";

import { useRef, useState, useTransition } from "react";
import { uploadPhoto } from "@/app/actions";
import { Button } from "@/components/ui/button";

/** The uploaded photo's longest side in pixels: sharp in any avatar, small enough for the 1 MB Server Action limit. */
const MAX_SIDE = 512;

/** The picked image scaled down to at most 512px on its longest side, as a JPEG. */
async function toJpeg(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file); // applies the photo's EXIF orientation
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // JPEG has no transparency; without this a transparent PNG turns black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("Could not encode the photo as JPEG");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

/** Picks, resizes and uploads the viewer's profile photo, replacing the current one. */
export function PhotoUpload({ hasPhoto }: { hasPhoto: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string>();

  const upload = (file: File) =>
    startTransition(async () => {
      const photo = await toJpeg(file).catch(() => null);
      if (!photo) return setMessage("Couldn't read that image. Try a JPEG or PNG.");
      const form = new FormData();
      form.set("photo", photo);
      const result = await uploadPhoto(form);
      setMessage("ok" in result ? "Photo saved." : "Couldn't save that photo. Try another one.");
    });

  return (
    <div className="mt-3 space-y-1">
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so picking the same file again still uploads
          if (file) upload(file);
        }}
      />
      <Button variant="outline" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? "Uploading…" : hasPhoto ? "Change photo" : "Add photo"}
      </Button>
      {/* Always mounted so screen readers announce the result. */}
      <p role="status" className="text-sm empty:hidden">
        {message}
      </p>
    </div>
  );
}
