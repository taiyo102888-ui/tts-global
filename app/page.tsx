"use client";

import { useEffect, useMemo, useRef, useState } from "react";

async function loadPuter() {
  await new Promise<void>((resolve, reject) => {
    if (document.querySelector('script[data-puter="v2"]')) return resolve();
    const s = document.createElement("script");
    s.src = "https://js.puter.com/v2/";
    s.async = true;
    s.dataset.puter = "v2";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load Puter.js"));
    document.body.appendChild(s);
  });
}

async function extractBlob(res: any): Promise<Blob | null> {
  if (!res) return null;
  if (typeof res === "string") {
    const r = await fetch(res);
    return r.ok ? await r.blob() : null;
  }
  if (res instanceof Blob) return res;
  if (res?.url) {
    const r = await fetch(res.url);
    return r.ok ? await r.blob() : null;
  }
  if (res?.audio instanceof Blob) return res.audio;
  if (res?.src) {
    const r = await fetch(res.src);
    return r.ok ? await r.blob() : null;
  }
  return null;
}

export default function Home() {
  const [text, setText] = useState(
    "This is a simple voice generation demo.\nPaste your script here."
  );
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastUrlRef = useRef<string | null>(null);

  useEffect(() => {
    loadPuter().catch((e) => setError(e.message));
    return () => {
      if (lastUrlRef.current) URL.revokeObjectURL(lastUrlRef.current);
    };
  }, []);

  const canGenerate = useMemo(
    () => text.trim().length > 0 && text.length <= 3000 && !loading,
    [text, loading]
  );

  async function generate() {
    setError(null);
    setLoading(true);
    try {
      const puter = (window as any).puter;
      if (!puter?.ai?.txt2speech) throw new Error("TTS not available");

      if (lastUrlRef.current) {
        URL.revokeObjectURL(lastUrlRef.current);
        lastUrlRef.current = null;
      }

      const res = await puter.ai.txt2speech(text);
      const blob = await extractBlob(res);
      if (!blob) throw new Error("Unexpected TTS response");

      const url = URL.createObjectURL(blob);
      lastUrlRef.current = url;
      setAudioUrl(url);
    } catch (e: any) {
      setError(e.message ?? "Failed to generate audio");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        maxWidth: 900,
        margin: "0 auto",
        padding: 24,
        fontFamily:
          "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial",
      }}
    >
      <h1 style={{ fontSize: 36, fontWeight: 900 }}>
        Instant Text to Voice
      </h1>
      <p style={{ fontSize: 18, opacity: 0.8, marginTop: 8 }}>
        Paste your script and generate voice in seconds.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        style={{
          width: "100%",
          marginTop: 20,
          padding: 16,
          fontSize: 20,
          lineHeight: 1.6,
          borderRadius: 14,
          border: "1px solid #ddd",
        }}
      />

      <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
        <button
          onClick={generate}
          disabled={!canGenerate}
          style={{
            padding: "14px 20px",
            fontSize: 18,
            fontWeight: 800,
            borderRadius: 14,
            border: "1px solid #111",
            background: canGenerate ? "#111" : "#eee",
            color: canGenerate ? "#fff" : "#111",
            cursor: canGenerate ? "pointer" : "not-allowed",
          }}
        >
          {loading ? "Generating..." : "Generate"}
        </button>
      </div>

      {error && (
        <p style={{ marginTop: 14, color: "crimson" }}>
          Error: {error}
        </p>
      )}

      {audioUrl && (
        <div style={{ marginTop: 20 }}>
          <audio controls src={audioUrl} style={{ width: "100%" }} />
        </div>
      )}
    </main>
  );
}
