"use client";

import { useId, useRef, useState } from "react";

const INPUT_CLASS = "w-full rounded border border-[var(--line-strong)] bg-[var(--paper)] px-3 py-2";

/**
 * Drop-in replacement for the plain "Video URL" / "Audio URL" text inputs in
 * the instructor lesson editor. Still a normal <input name="..."> as far as
 * the surrounding <form action={createLessonAction}> is concerned — the
 * upload just fills the value in before the instructor hits Save, so no
 * server action needs to change.
 *
 * Uploads go straight from the browser to Cloudflare R2 via a short-lived
 * presigned URL (fetched from /api/instructor/upload-url), never through a
 * Vercel function — see src/lib/r2.ts for why that matters.
 */
export function VideoUploadField({
  name,
  defaultValue,
  courseId,
  kind,
  label,
}: {
  name: string;
  defaultValue?: string | null;
  courseId: string;
  kind: "video" | "audio";
  label: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [status, setStatus] = useState<"idle" | "requesting" | "uploading" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const accept = kind === "video" ? "video/mp4,video/webm,video/quicktime" : "audio/mpeg,audio/mp4,audio/ogg,audio/wav";

  async function handleFile(file: File) {
    setError(null);
    setStatus("requesting");
    setProgress(0);

    try {
      const res = await fetch("/api/instructor/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          fileName: file.name,
          contentType: file.type,
          size: file.size,
          kind,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't get an upload URL.");

      setStatus("uploading");
      await uploadWithProgress(data.uploadUrl, file, setProgress);

      setUrl(data.publicUrl);
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Upload failed.");
    }
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-xs font-medium text-[var(--ink-soft)]">
        {label}
      </label>
      <input
        id={inputId}
        name={name}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder={kind === "video" ? "Video URL (mp4/webm) — or upload a file below" : "Audio URL (mp3) — or upload a file below"}
        className={INPUT_CLASS}
      />

      <div className="flex items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = ""; // allow re-selecting the same file
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={status === "requesting" || status === "uploading"}
          className="border border-[var(--line-strong)] rounded px-3 py-1.5 text-xs font-semibold hover:bg-[var(--paper-sunk)] disabled:opacity-50"
        >
          {status === "uploading" ? `Uploading… ${progress}%` : status === "requesting" ? "Starting…" : `Upload ${kind} file`}
        </button>
        {status === "done" && <span className="text-xs text-[var(--pine)] font-medium">Uploaded ✓</span>}
        {status === "error" && <span className="text-xs text-[var(--crit)]">{error}</span>}
      </div>

      {status === "uploading" && (
        <div className="h-1.5 w-full rounded bg-[var(--paper-sunk)] overflow-hidden">
          <div className="h-full bg-[var(--pine)] transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}

function uploadWithProgress(uploadUrl: string, file: File, onProgress: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("Upload failed — network error."));
    xhr.send(file);
  });
}
