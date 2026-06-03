import { useEffect, useState } from "react";
import { Calendar, Columns3, Rows3, Trash2 } from "lucide-react";
import { api } from "../api/client";
import QueryPanel from "./QueryPanel";

export default function DatasetDetails({ dataset, onDelete, onPinCreated }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dataset?._id) {
      return;
    }

    let cancelled = false;

    queueMicrotask(() => {
      setLoading(true);
      setError("");

      api
        .get(`/datasets/${dataset._id}`)
        .then((response) => {
          if (!cancelled) {
            setDetail(response.data);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err.response?.data?.message || "Unable to load dataset.");
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [dataset?._id]);

  if (!dataset) {
    return (
      <section className="detail-panel empty-detail">
        <Columns3 size={32} aria-hidden="true" />
        <h2>No dataset selected</h2>
      </section>
    );
  }

  const hasFreshDetail = detail?.dataset?._id === dataset._id;
  const activeDataset = hasFreshDetail ? detail.dataset : dataset;
  const rows = hasFreshDetail ? detail.rows : [];

  return (
    <section className="detail-panel">
      <div className="detail-header">
        <div>
          <p className="eyebrow">Current dataset</p>
          <h2>{activeDataset.name}</h2>
        </div>
        <button className="icon-button danger" type="button" onClick={() => onDelete(activeDataset._id)} title="Delete">
          <Trash2 size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="dataset-meta">
        <span>
          <Rows3 size={16} aria-hidden="true" />
          {activeDataset.rowCount.toLocaleString()} rows
        </span>
        <span>
          <Columns3 size={16} aria-hidden="true" />
          {activeDataset.columns.length} columns
        </span>
        <span>
          <Calendar size={16} aria-hidden="true" />
          {formatDate(activeDataset.createdAt)}
        </span>
      </div>

      {loading ? <p className="muted">Loading</p> : null}
      {error ? <p className="banner-error">{error}</p> : null}

      <QueryPanel dataset={activeDataset} onPinCreated={onPinCreated} />

      <section className="schema-section">
        <h3>Schema</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Field</th>
                <th>Original</th>
                <th>Type</th>
                <th>Examples</th>
              </tr>
            </thead>
            <tbody>
              {activeDataset.columns.map((column) => (
                <tr key={column.key}>
                  <td>{column.key}</td>
                  <td>{column.originalName}</td>
                  <td>
                    <span className={`type-pill ${column.type}`}>{column.type}</span>
                  </td>
                  <td>{column.examples?.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="schema-section">
        <h3>Preview</h3>
        <div className="table-wrap preview-table">
          <table>
            <thead>
              <tr>
                {activeDataset.columns.map((column) => (
                  <th key={column.key}>{column.key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${activeDataset._id}-${index}`}>
                  {activeDataset.columns.map((column) => (
                    <td key={column.key}>{formatValue(row[column.key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function formatValue(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  return String(value);
}

function formatDate(value) {
  if (!value) {
    return "Today";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
