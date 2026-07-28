"use client";

import { useState } from "react";

type UploadStatus = "idle" | "uploading" | "done" | "error";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${units[index]}`;
}

export default function UploadPage() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [accessInput, setAccessInput] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const [passcode, setPasscode] = useState("");
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const ACCESS_CODE = "codestory";

  const handleUnlock = () => {
    if (accessInput.trim().toLowerCase() === ACCESS_CODE) {
      setIsUnlocked(true);
      return;
    }

    setErrorMsg("Incorrect phrase.");
  };

  const handleUpload = async () => {
    if (!file || !passcode.trim()) {
      setErrorMsg("Select a file and enter the passcode.");
      setStatus("error");
      return;
    }

    setStatus("uploading");
    setErrorMsg("");
    setProgress(0);

    try {
      // Step 1: ask our API for a presigned upload URL
      const res = await fetch("/api/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalFilename: file.name,
          passcode,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to get upload URL");
      }

      const { uploadUrl } = await res.json();

      // Step 2: upload directly to B2 using XHR so we can track progress
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.open("PUT", uploadUrl);
        xhr.responseType = "text";

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const pct = Math.round((event.loaded / event.total) * 100);
            setProgress(pct);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setProgress(100);
            resolve();
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        };

        xhr.onerror = () => reject(new Error("Upload failed"));
        xhr.onabort = () => reject(new Error("Upload cancelled"));
        xhr.setRequestHeader("x-amz-meta-original-name", file.name);
        xhr.send(file);
      });

      setStatus("done");
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err?.message || "Something went wrong");
    }
  };

  const isUploading = status === "uploading";

  if (!isUnlocked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-center text-2xl font-semibold text-slate-900">
            What&apos;s on your mind?
          </h1>
          <p className="mt-2 text-center text-sm text-slate-500">
            Enter the secret phrase to continue.
          </p>

          <input
            type="password"
            value={accessInput}
            onChange={(e) => {
              setAccessInput(e.target.value);
              setErrorMsg("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleUnlock();
            }}
            autoFocus
            placeholder="Enter phrase"
            className="mt-6 block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-900"
          />

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <button
            onClick={handleUnlock}
            className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Continue
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">Upload File</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose a file, enter the passcode, and upload with live progress.
          </p>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Select file
            </span>
            <input
              type="file"
              onChange={(e) => {
                const selected = e.target.files?.[0] || null;
                setFile(selected);
                setStatus("idle");
                setErrorMsg("");
                setProgress(0);
              }}
              className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-800"
            />
          </label>

          {file && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              <div className="font-medium text-slate-900">{file.name}</div>
              <div className="mt-1 text-slate-500">
                {formatBytes(file.size)} • {file.type || "Unknown type"}
              </div>
            </div>
          )}

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Passcode
            </span>
            <input
              type="password"
              placeholder="Enter passcode"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setStatus("idle");
                setErrorMsg("");
              }}
              className="block w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none transition focus:border-slate-900"
            />
          </label>

          <button
            onClick={handleUpload}
            disabled={isUploading}
            className={`flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-medium text-white transition ${
              isUploading
                ? "cursor-not-allowed bg-slate-500"
                : "bg-slate-900 hover:bg-slate-800"
            }`}
          >
            {isUploading ? `Uploading... ${progress}%` : "Upload"}
          </button>

          {isUploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Upload progress</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-slate-900 transition-all duration-200 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {status === "done" && (
            <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              Upload complete. File is ready to download.
            </div>
          )}

          {status === "error" && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}