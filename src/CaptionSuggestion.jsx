import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { useThreads } from "./useThreads";

export default function CaptionSuggestion({ product, count, apply }) {
  const profile = useThreads("/api/threads");
  const [result, save] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!profile?.aiEnabled) return null;

  async function request() {
    setBusy(true);
    save(null);
    try {
      const response = await fetch("/api/threads?caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: { name: product.name, cat: product.cat, tip: product.tip },
          count,
        }),
      });
      if (!response.ok) throw new Error("AI unavailable");
      const { parts } = await response.json();
      save({ parts, count });
    } catch {
      save({ error: true });
    } finally {
      setBusy(false);
    }
  }

  const canApply = result?.parts?.length === count && result.count === count;
  return (
    <div className="captionSuggestion">
      <button type="button" className="btn" disabled={busy} onClick={request}>
        <Sparkles /> {busy ? "Menyiapkan usulan…" : "Usulkan teks dengan AI"}
      </button>
      {result?.error && (
        <p role="status">
          AI sedang tidak tersedia. Kamu bisa memakai templat atau menulis
          sendiri.
        </p>
      )}
      {result?.parts && !canApply && (
        <p role="status">Jumlah bagian berubah. Buat usulan baru.</p>
      )}
      {canApply && (
        <div className="post">
          <h3>Usulan AI</h3>
          <ol className="importRows">
            {result.parts.map((text, index) => (
              <li key={index}>{text}</li>
            ))}
          </ol>
          <p>Periksa fakta produk sebelum memakai usulan.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              apply(result.parts);
              save(null);
            }}
          >
            Gunakan usulan
          </button>
        </div>
      )}
    </div>
  );
}
