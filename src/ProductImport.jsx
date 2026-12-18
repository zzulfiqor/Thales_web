import React, { useRef, useState } from "react";
import { Download } from "lucide-react";
import { money } from "./data";
import { Pic } from "./ui";
import { requestRecommendations } from "./companion";
import {
  previewProductRows,
  readProductFile,
  templateUrl,
} from "./productImport";

export default function ProductImport({ products, save }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selection = useRef(0);
  async function pick(file) {
    const pickId = ++selection.current;
    setResult(null);
    setError("");
    setBusy(Boolean(file));
    if (!file) return;
    try {
      const rows = await readProductFile(file);
      let preview = previewProductRows(rows, products);
      if (preview.added.some((p) => !p.image) || preview.duplicates) {
        const companion = await requestRecommendations(window, 1000);
        if (companion.items.length)
          preview = previewProductRows(rows, products, companion.items);
      }
      if (selection.current === pickId) setResult(preview);
    } catch (reason) {
      if (selection.current === pickId)
        setError(
          reason instanceof Error
            ? reason.message
            : "Berkas tidak bisa dibaca.",
        );
    } finally {
      if (selection.current === pickId) setBusy(false);
    }
  }
  return (
    <div className="stack">
      <p>
        Impor hingga 500 produk dari CSV atau lembar pertama Excel (.xlsx). Isi
        kolom opsional <code>image_url</code> dengan tautan langsung ke foto.
        Foto dari Companion ikut dipakai jika sumber produk cocok.
      </p>
      <a
        className="link"
        href={templateUrl}
        download="template-produk-thales.csv"
      >
        <Download size={15} /> Unduh template CSV
      </a>
      <label>
        Berkas produk
        <input
          type="file"
          accept=".csv,.xlsx"
          onChange={(event) => pick(event.target.files[0])}
        />
      </label>
      {busy && <p role="status">Memeriksa berkas…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {result && (
        <>
          <p role="status">
            <strong>{result.added.length} siap diimpor</strong> ·{" "}
            {result.duplicates} duplikat · {result.errors.length} bermasalah
          </p>
          {result.photos.length > 0 && (
            <p>
              {result.photos.length} foto akan ditambahkan pada produk yang
              sudah ada.
            </p>
          )}
          {result.added.some((p) => !p.image) && (
            <small>
              {result.added.filter((p) => !p.image).length} produk belum punya
              foto. Kamu bisa menambahkannya dari detail produk.
            </small>
          )}
          {result.added.length > 0 && (
            <ul className="importRows" aria-label="Pratinjau produk">
              {result.added.slice(0, 6).map((p) => (
                <li key={p.sourceKey} className="importPhotoRow">
                  <Pic p={p} decorative />
                  <div>
                    <b>{p.name}</b>
                    <small>
                      {p.cat} · {money(p.price)}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {result.added.length > 6 && (
            <small>Pratinjau menampilkan 6 produk pertama.</small>
          )}
          {result.errors.length > 0 && (
            <details open>
              <summary>Baris yang dilewati</summary>
              <ul className="importRows">
                {result.errors.map((e) => (
                  <li key={e.row}>
                    Baris {e.row} · {e.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className="actions">
            <button
              className="btn primary"
              disabled={!result.added.length && !result.photos.length}
              onClick={() => save(result.added, result.photos)}
            >
              {result.added.length
                ? "Impor " + result.added.length + " produk"
                : "Tambahkan " + result.photos.length + " foto"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
