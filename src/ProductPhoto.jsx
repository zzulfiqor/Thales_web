import React, { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { productImageUrl, readLocalPhoto } from "./productImage";

export default function ProductPhoto({ hasPhoto, save }) {
  const [opened, setOpened] = useState(false);
  const [url, setUrl] = useState("");
  const [photo, setPhoto] = useState("");
  const [loaded, setLoaded] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selection = useRef(0);
  const image = photo || productImageUrl(url);

  async function choose(file) {
    const pending = ++selection.current;
    setPhoto("");
    setError("");
    setBusy(Boolean(file));
    if (!file) return;
    try {
      const data = await readLocalPhoto(file);
      if (pending !== selection.current) return;
      setUrl("");
      setPhoto(data);
    } catch (reason) {
      if (pending === selection.current)
        setError(reason.message || "Foto tidak dapat dibaca.");
    } finally {
      if (pending === selection.current) setBusy(false);
    }
  }

  if (!opened)
    return (
      <button className="link" onClick={() => setOpened(true)}>
        <ImagePlus size={16} /> {hasPhoto ? "Ganti foto" : "Tambah foto"}
      </button>
    );

  return (
    <form
      className="stack photoEditor"
      onSubmit={(event) => {
        event.preventDefault();
        if (!image || loaded !== image || busy || error) return;
        save(image);
        setOpened(false);
        setUrl("");
        setPhoto("");
      }}
    >
      <label>
        URL foto (HTTPS)
        <input
          value={url}
          type="url"
          placeholder="https://…"
          onChange={(event) => {
            selection.current++;
            setPhoto("");
            setBusy(false);
            setError("");
            setUrl(event.target.value);
          }}
        />
      </label>
      <label>
        Atau pilih berkas foto
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => choose(event.target.files[0])}
        />
      </label>
      {(busy || (image && loaded !== image && !error)) && (
        <small role="status">Menyiapkan foto…</small>
      )}
      {image && !error && (
        <img
          className="photoPreview"
          src={image}
          alt="Pratinjau foto produk"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(image)}
          onError={() =>
            setError("Foto tidak bisa dimuat. Coba URL atau berkas lain.")
          }
        />
      )}
      {(error || (url && !image)) && (
        <small className="error" role="alert">
          {error || "Gunakan tautan HTTPS langsung ke foto."}
        </small>
      )}
      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            selection.current++;
            setOpened(false);
            setPhoto("");
            setUrl("");
            setError("");
            setBusy(false);
          }}
        >
          Batal
        </button>
        <button
          className="btn primary"
          disabled={!image || loaded !== image || busy || Boolean(error)}
        >
          Simpan foto
        </button>
      </div>
    </form>
  );
}
