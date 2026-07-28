"use client";

import { useState } from "react";

export default function DownloadPage() {
  const [passcode, setPasscode] = useState("");
  const [status, setStatus] = useState<"idle" | "fetching" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleDownload = async () => {
    if (!passcode) {
      setErrorMsg("Enter the passcode.");
      return;
    }

    setStatus("fetching");
    setErrorMsg("");

    try {
      const res = await fetch("/api/download-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to get download URL");
      }

      const { downloadUrl } = await res.json();

      // Trigger browser download directly from B2
      window.location.href = downloadUrl;

      setStatus("idle");
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err.message || "Something went wrong");
    }
  };

  return (
    <main className="max-w-md mx-auto mt-20 p-6 border rounded-lg">
      <h1 className="text-xl font-semibold mb-4">Download File</h1>

      <input
        type="password"
        placeholder="Passcode"
        value={passcode}
        onChange={(e) => setPasscode(e.target.value)}
        className="mb-4 block w-full border rounded px-3 py-2"
      />

      <button
        onClick={handleDownload}
        disabled={status === "fetching"}
        className="bg-black text-white px-4 py-2 rounded w-full"
      >
        {status === "fetching" ? "Preparing download..." : "Download"}
      </button>

      {status === "error" && (
        <p className="text-red-600 mt-4">{errorMsg}</p>
      )}
    </main>
  );
}