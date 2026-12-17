import React, { useRef, useState } from "react";
import { Download } from "lucide-react";
import { money } from "./data";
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
      if (selection.current === pickId)
        setResult(previewProductRows(rows, products));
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
        Impor hingga 500 produk dari CSV atau lembar pertama Excel (.xlsx).
        Katalog ini disimpan di browser.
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
          {result.added.length > 0 && (
            <ul className="importRows" aria-label="Pratinjau produk">
              {result.added.slice(0, 6).map((p) => (
                <li key={p.sourceKey}>
                  <b>{p.name}</b>
                  <small>
                    {p.cat} · {money(p.price)}
                  </small>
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
              disabled={!result.added.length}
              onClick={() => save(result.added)}
            >
              Impor {result.added.length} produk
            </button>
          </div>
        </>
      )}
    </div>
  );
}
