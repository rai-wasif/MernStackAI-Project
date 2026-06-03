import { useRef, useState } from "react";
import { FileUp, Loader2, Upload } from "lucide-react";
import { api } from "../api/client";

export default function DatasetUpload({ onUploaded }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [name, setName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function chooseFile(nextFile) {
    if (!nextFile) {
      return;
    }

    setFile(nextFile);
    setName(nextFile.name.replace(/\.csv$/i, ""));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!file) {
      setError("Choose a CSV file.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("name", name);

      const response = await api.post("/datasets", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setFile(null);
      setName("");
      onUploaded(response.data.dataset);
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="upload-panel" onSubmit={handleSubmit}>
      <div className="panel-title">
        <FileUp size={18} aria-hidden="true" />
        <h2>Upload CSV</h2>
      </div>

      <button
        className={dragging ? "drop-zone dragging" : "drop-zone"}
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          chooseFile(event.dataTransfer.files?.[0]);
        }}
      >
        <Upload size={24} aria-hidden="true" />
        <span>{file ? file.name : "Select CSV"}</span>
      </button>

      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept=".csv,text/csv"
        onChange={(event) => chooseFile(event.target.files?.[0])}
      />

      <label>
        Dataset name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>

      {error ? <p className="form-error">{error}</p> : null}

      <button className="primary-action" type="submit" disabled={submitting}>
        {submitting ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Upload size={18} aria-hidden="true" />}
        {submitting ? "Uploading" : "Upload"}
      </button>
    </form>
  );
}

