import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, Database, LayoutDashboard, LogOut, RefreshCw } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../hooks/useAuth";
import DatasetDetails from "./DatasetDetails";
import DatasetUpload from "./DatasetUpload";
import PinnedDashboard from "./PinnedDashboard";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [datasets, setDatasets] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [activeView, setActiveView] = useState("datasets");
  const [pinRefreshKey, setPinRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const selectedDataset = useMemo(
    () => datasets.find((dataset) => dataset._id === selectedId),
    [datasets, selectedId]
  );

  const loadDatasets = useCallback(async (nextSelectedId) => {
    setError("");
    setLoading(true);

    try {
      const response = await api.get("/datasets");
      const nextDatasets = response.data.datasets;
      setDatasets(nextDatasets);
      setSelectedId((current) => {
        if (nextSelectedId !== undefined) {
          return nextSelectedId || nextDatasets[0]?._id || "";
        }

        if (current && nextDatasets.some((dataset) => dataset._id === current)) {
          return current;
        }

        return nextDatasets[0]?._id || "";
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load datasets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadDatasets();
    });
  }, [loadDatasets]);

  async function handleDelete(datasetId) {
    await api.delete(`/datasets/${datasetId}`);
    setSelectedId("");
    await loadDatasets();
  }

  const selectedRows = selectedDataset?.rowCount || 0;
  const totalColumns = selectedDataset?.columns?.length || 0;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">DataCanvas</p>
          <h1>{activeView === "dashboard" ? "Dashboard" : "Datasets"}</h1>
        </div>
        <div className="topbar-actions">
          <div className="view-tabs" aria-label="Workspace view">
            <button
              type="button"
              className={activeView === "datasets" ? "active" : ""}
              onClick={() => setActiveView("datasets")}
            >
              <Database size={16} aria-hidden="true" />
              Datasets
            </button>
            <button
              type="button"
              className={activeView === "dashboard" ? "active" : ""}
              onClick={() => setActiveView("dashboard")}
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              Dashboard
            </button>
          </div>
          <span>{user.name}</span>
          <button className="icon-button" type="button" onClick={() => loadDatasets()} title="Refresh">
            <RefreshCw size={18} aria-hidden="true" />
          </button>
          <button className="icon-button danger" type="button" onClick={logout} title="Logout">
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      <section className="metrics-band" aria-label="Workspace metrics">
        <button className="metric-card" type="button" onClick={() => setActiveView("datasets")}>
          <span>{datasets.length}</span>
          <p>Datasets</p>
        </button>
        <button className="metric-card" type="button" onClick={() => setActiveView("datasets")}>
          <span>{selectedRows.toLocaleString()}</span>
          <p>{selectedDataset ? "Selected rows" : "Rows"}</p>
        </button>
        <button className="metric-card" type="button" onClick={() => setActiveView("datasets")}>
          <span>{totalColumns}</span>
          <p>Selected columns</p>
        </button>
        <button className="metric-card" type="button" onClick={() => setActiveView("dashboard")}>
          <span>
            <BarChart3 size={24} aria-hidden="true" />
          </span>
          <p>AI charts ready</p>
        </button>
      </section>

      {error ? <p className="banner-error">{error}</p> : null}

      {activeView === "dashboard" ? (
        <PinnedDashboard
          datasets={datasets}
          refreshKey={pinRefreshKey}
          selectedDatasetId={selectedId}
          onOpenDataset={(datasetId) => {
            setSelectedId(datasetId);
            setActiveView("datasets");
          }}
        />
      ) : (
        <section className="workspace-grid">
          <aside className="sidebar-panel">
            <DatasetUpload onUploaded={(dataset) => loadDatasets(dataset._id)} />

            <div className="dataset-list">
              <div className="panel-title">
                <Database size={18} aria-hidden="true" />
                <h2>Uploads</h2>
              </div>

              {loading ? <p className="muted">Loading</p> : null}

              {!loading && datasets.length === 0 ? <p className="muted">No datasets yet.</p> : null}

              <div className="dataset-buttons">
                {datasets.map((dataset) => (
                  <button
                    type="button"
                    key={dataset._id}
                    className={dataset._id === selectedId ? "dataset-button active" : "dataset-button"}
                    onClick={() => setSelectedId(dataset._id)}
                  >
                    <strong>{dataset.name}</strong>
                    <span>
                      {dataset.rowCount.toLocaleString()} rows / {dataset.columns.length} cols
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <DatasetDetails
            dataset={selectedDataset}
            onDelete={handleDelete}
            onPinCreated={() => setPinRefreshKey((current) => current + 1)}
          />
        </section>
      )}
    </main>
  );
}
