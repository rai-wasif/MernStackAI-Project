import { useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, TrendingUp } from "lucide-react";

const COLORS = ["#0f766e", "#2563eb", "#b45309", "#be123c", "#7c3aed", "#15803d", "#c2410c", "#0369a1"];

export default function ChartCard({ rows = [], chart, title, subtitle, actions, allowForecast = true }) {
  const chartRef = useRef(null);
  const [showForecast, setShowForecast] = useState(false);
  const normalizedRows = useMemo(() => normalizeRows(rows, chart), [rows, chart]);
  const forecastRows = useMemo(
    () => (showForecast ? addForecastRows(normalizedRows, chart) : normalizedRows),
    [chart, normalizedRows, showForecast]
  );
  const canForecast =
    allowForecast && chart?.type === "line" && chart?.xKey && chart?.yKey && normalizedRows.length >= 3;

  async function exportPng() {
    if (!chartRef.current) {
      return;
    }

    const canvas = await html2canvas(chartRef.current, {
      backgroundColor: "#ffffff",
      scale: 2,
    });
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${safeFileName(title || chart?.title || "datacanvas-chart")}.png`;
    link.click();
  }

  return (
    <div className="chart-card">
      <div className="chart-card-toolbar">
        <div>
          <strong>{title || chart?.title || "Chart"}</strong>
          {subtitle ? <span>{subtitle}</span> : null}
        </div>
        <div className="chart-actions">
          {actions}
          {canForecast ? (
            <button
              className={showForecast ? "secondary-action active" : "secondary-action"}
              type="button"
              onClick={() => setShowForecast((current) => !current)}
            >
              <TrendingUp size={16} aria-hidden="true" />
              Forecast
            </button>
          ) : null}
          <button className="icon-button" type="button" onClick={exportPng} title="Export PNG">
            <Download size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={chartRef} className="chart-export-surface">
        <ChartRenderer rows={forecastRows} chart={chart} />
      </div>
    </div>
  );
}

export function ChartRenderer({ rows, chart }) {
  if (!rows.length || chart?.type === "table" || !chart?.xKey || !chart?.yKey) {
    return <ResultTable rows={rows} />;
  }

  if (chart.type === "pie") {
    return (
      <div className="chart-box">
        <ResponsiveContainer width="100%" height={320}>
          <PieChart>
            <Tooltip />
            <Pie data={rows} dataKey={chart.yKey} nameKey={chart.xKey} outerRadius={110} label>
              {rows.map((row, index) => (
                <Cell key={row.__chartKey} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (chart.type === "line") {
    return (
      <div className="chart-box">
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={rows} margin={{ top: 16, right: 20, left: 8, bottom: 42 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={chart.xKey} angle={-25} textAnchor="end" interval={0} height={70} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey={chart.yKey}
              name="Actual"
              stroke="#0f766e"
              strokeWidth={3}
              dot={{ r: 3 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="forecast"
              name="Forecast"
              stroke="#b45309"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ r: 3 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={rows} margin={{ top: 16, right: 20, left: 8, bottom: 42 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey={chart.xKey} angle={-25} textAnchor="end" interval={0} height={70} />
          <YAxis />
          <Tooltip />
          <Bar dataKey={chart.yKey} fill="#0f766e" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ResultTable({ rows }) {
  const keys = Object.keys(rows[0] || {}).filter((key) => key !== "__chartKey" && key !== "forecast");

  if (!keys.length) {
    return <p className="muted">No results returned.</p>;
  }

  return (
    <div className="table-wrap preview-table">
      <table>
        <thead>
          <tr>
            {keys.map((key) => (
              <th key={key}>{key}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.__chartKey}>
              {keys.map((key) => (
                <td key={key}>{formatValue(row[key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function normalizeRows(rows, chart) {
  return rows.map((row, index) => {
    const normalized = { ...row, __chartKey: `${index}` };

    if (chart?.xKey && row[chart.xKey] && typeof row[chart.xKey] === "object") {
      normalized[chart.xKey] = JSON.stringify(row[chart.xKey]);
    }

    return normalized;
  });
}

function addForecastRows(rows, chart) {
  if (!chart?.yKey || !chart?.xKey || rows.length < 3) {
    return rows;
  }

  const points = rows
    .map((row, index) => ({ x: index, y: Number(row[chart.yKey]) }))
    .filter((point) => Number.isFinite(point.y));

  if (points.length < 3) {
    return rows;
  }

  const { slope, intercept } = linearRegression(points);
  const nextRows = Array.from({ length: Math.min(6, Math.max(3, Math.ceil(rows.length / 4))) }, (_, index) => {
    const x = rows.length + index;
    const forecast = Math.max(0, slope * x + intercept);

    return {
      __chartKey: `forecast-${index}`,
      [chart.xKey]: `Forecast ${index + 1}`,
      [chart.yKey]: null,
      forecast: Number(forecast.toFixed(2)),
    };
  });

  return [
    ...rows.map((row, index) => ({
      ...row,
      forecast: index === rows.length - 1 ? row[chart.yKey] : null,
    })),
    ...nextRows,
  ];
}

function linearRegression(points) {
  const n = points.length;
  const sumX = points.reduce((sum, point) => sum + point.x, 0);
  const sumY = points.reduce((sum, point) => sum + point.y, 0);
  const sumXY = points.reduce((sum, point) => sum + point.x * point.y, 0);
  const sumXX = points.reduce((sum, point) => sum + point.x * point.x, 0);
  const denominator = n * sumXX - sumX * sumX || 1;
  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  return { slope, intercept };
}

function formatValue(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

function safeFileName(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

