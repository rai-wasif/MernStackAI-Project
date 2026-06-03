import { useEffect, useState } from "react";
import { BarChart3, Database, PinOff, RefreshCw } from "lucide-react";
import { api } from "../api/client";
import ChartCard from "./ChartCard";

export default function PinnedDashboard({ datasets = [], refreshKey = 0, selectedDatasetId, onOpenDataset }) {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPins() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/pins");
      setPins(response.data.pins);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      loadPins();
    });
  }, [refreshKey]);

  async function removePin(pinId) {
    await api.delete(`/pins/${pinId}`);
    await loadPins();
  }

  return (
    <section className="dashboard-panel">
      <div className="dashboard-header">
        <div>
          <p className="eyebrow">Saved dashboard</p>
          <h2>Pinned charts</h2>
        </div>
        <button className="secondary-action" type="button" onClick={loadPins}>
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error ? <p className="banner-error">{error}</p> : null}
      {loading ? <p className="muted">Loading saved charts.</p> : null}

      <section className="dashboard-datasets">
        <div className="panel-title">
          <Database size={18} aria-hidden="true" />
          <h3>Uploaded datasets</h3>
        </div>
        {datasets.length ? (
          <div className="dashboard-dataset-grid">
            {datasets.map((dataset) => (
              <button
                type="button"
                key={dataset._id}
                className={dataset._id === selectedDatasetId ? "dashboard-dataset active" : "dashboard-dataset"}
                onClick={() => onOpenDataset?.(dataset._id)}
              >
                <strong>{dataset.name}</strong>
                <span>
                  {dataset.rowCount.toLocaleString()} rows / {dataset.columns.length} columns
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">Upload a CSV to start building dashboards.</p>
        )}
      </section>

      {!loading && pins.length === 0 ? (
        <div className="empty-dashboard">
          <BarChart3 size={36} aria-hidden="true" />
          <h3>No pinned charts yet</h3>
          <p>Ask a dataset question, then pin the result to build this dashboard.</p>
        </div>
      ) : null}

      <div className="pinned-grid">
        {pins.map((item) => (
          <div className="pinned-card" key={item.pin.id}>
            {item.error ? (
              <div className="pin-error">
                <strong>{item.pin.title}</strong>
                <p>{item.error}</p>
                <button className="secondary-action" type="button" onClick={() => removePin(item.pin.id)}>
                  <PinOff size={16} aria-hidden="true" />
                  Remove
                </button>
              </div>
            ) : (
              <ChartCard
                rows={item.data}
                chart={item.chart}
                title={item.pin.title}
                subtitle={`${item.pin.dataset?.name || "Dataset"} / ${item.pin.question}`}
                actions={
                  <button className="secondary-action" type="button" onClick={() => removePin(item.pin.id)}>
                    <PinOff size={16} aria-hidden="true" />
                    Remove
                  </button>
                }
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
