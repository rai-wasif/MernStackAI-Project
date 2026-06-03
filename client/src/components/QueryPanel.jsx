import { useEffect, useMemo, useState } from "react";
import { Bot, Clock3, Lightbulb, Pin, Play, Sparkles } from "lucide-react";
import { api } from "../api/client";
import ChartCard from "./ChartCard";

export default function QueryPanel({ dataset, onPinCreated }) {
  const [question, setQuestion] = useState("show me revenue by city as a bar chart");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pinning, setPinning] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const guide = useMemo(() => buildQuestionGuide(dataset), [dataset]);

  useEffect(() => {
    queueMicrotask(() => {
      setResult(null);
      setError("");
      setSuccess("");
      setQuestion(guide.questions[0]);
    });
  }, [dataset?._id, guide]);

  useEffect(() => {
    let cancelled = false;

    if (!dataset?._id) {
      queueMicrotask(() => {
        if (!cancelled) {
          setHistory([]);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    queueMicrotask(() => {
      api.get(`/history?datasetId=${dataset._id}`).then((response) => {
        if (!cancelled) {
          setHistory(response.data.history);
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, [dataset?._id]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!dataset?._id || !question.trim()) {
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post("/queries", {
        datasetId: dataset._id,
        question,
      });

      setResult(response.data);
      await loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to generate chart.");
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory() {
    if (!dataset?._id) {
      return;
    }

    const response = await api.get(`/history?datasetId=${dataset._id}`);
    setHistory(response.data.history);
  }

  async function pinResult() {
    if (!result || !dataset?._id) {
      return;
    }

    setPinning(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/pins", {
        datasetId: dataset._id,
        title: result.chart.title,
        question: result.question,
        explanation: result.explanation,
        chart: result.chart,
        pipeline: result.pipeline,
      });
      setSuccess("Pinned to dashboard.");
      onPinCreated?.();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to pin chart.");
    } finally {
      setPinning(false);
    }
  }

  return (
    <section className="query-section">
      <div className="query-heading">
        <div>
          <p className="eyebrow">Analysis</p>
          <h3>Ask your data</h3>
        </div>
        <span className="ai-chip">
          <Bot size={15} aria-hidden="true" />
          {result?.source === "groq" ? "Groq" : result?.source === "cache" ? "Cache" : "Fallback"}
        </span>
      </div>

      <form className="query-form" onSubmit={handleSubmit}>
        <input value={question} onChange={(event) => setQuestion(event.target.value)} />
        <button className="primary-action" type="submit" disabled={loading}>
          {loading ? <Sparkles className="spin" size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {loading ? "Running" : "Ask"}
        </button>
      </form>

      <div className="question-guide">
        <div className="guide-header">
          <div className="panel-title">
            <Lightbulb size={17} aria-hidden="true" />
            <h3>Question guide</h3>
          </div>
          <span>{guide.schemaLabel}</span>
        </div>

        <div className="capability-grid">
          {guide.capabilities.map((item) => (
            <div key={item.title}>
              <strong>{item.title}</strong>
              <span>{item.description}</span>
            </div>
          ))}
        </div>

        <div className="suggestion-list">
          {guide.questions.map((item) => (
            <button type="button" key={item} onClick={() => setQuestion(item)}>
              {item}
            </button>
          ))}
        </div>
      </div>

      {error ? <p className="banner-error">{error}</p> : null}
      {success ? <p className="banner-success">{success}</p> : null}

      {result ? (
        <div className="query-result">
          <ChartCard
            rows={result.data}
            chart={result.chart}
            title={result.chart.title}
            subtitle={`${result.explanation || ""} ${result.note || ""}`.trim()}
            actions={
              <button className="secondary-action" type="button" onClick={pinResult} disabled={pinning}>
                <Pin size={16} aria-hidden="true" />
                {pinning ? "Pinning" : "Pin"}
              </button>
            }
          />

          <details className="pipeline-details">
            <summary>MongoDB pipeline</summary>
            <pre>{JSON.stringify(result.pipeline, null, 2)}</pre>
          </details>
        </div>
      ) : null}

      <div className="history-panel">
        <div className="panel-title">
          <Clock3 size={17} aria-hidden="true" />
          <h3>Recent questions</h3>
        </div>
        {history.length ? (
          <div className="history-list">
            {history.slice(0, 8).map((item) => (
              <button
                type="button"
                key={item._id}
                onClick={() => setQuestion(item.question)}
                title={item.question}
              >
                <span>{item.question}</span>
                <small>
                  {item.chart?.type || "table"} / {item.source}
                </small>
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">Ask a question to build history.</p>
        )}
      </div>
    </section>
  );
}

function buildQuestionGuide(dataset) {
  const columns = dataset?.columns || [];
  const numeric = columns.find((column) => column.type === "number");
  const date = columns.find((column) => column.type === "date");
  const category =
    columns.find((column) => /city|category|region|segment|type/i.test(column.key) && column.type !== "number") ||
    columns.find((column) => column.type === "string");
  const secondaryCategory = columns.find(
    (column) => column.type === "string" && column.key !== category?.key
  );
  const metric = numeric?.key || "amount";
  const group = category?.key || "category";
  const secondGroup = secondaryCategory?.key || group;
  const dateField = date?.key || "date";
  const questions = uniqueQuestions([
    numeric && category ? `show me ${metric} by ${group} as a bar chart` : null,
    numeric && category ? `top 5 ${group} by ${metric}` : null,
    numeric && category ? `show ${group} share as a pie chart` : null,
    numeric && date ? `show ${metric} over time as a line chart` : null,
    numeric && date ? `show monthly ${metric} trend by ${dateField}` : null,
    category ? `count records by ${group}` : null,
    numeric && secondaryCategory ? `show me ${metric} by ${secondGroup} as a table` : null,
    numeric ? `list top 10 rows by ${metric}` : null,
  ]);

  return {
    schemaLabel: columns.length ? `${columns.length} detected fields` : "Upload a CSV first",
    capabilities: [
      {
        title: "Rank",
        description: "Top products, cities, customers, or categories.",
      },
      {
        title: "Compare",
        description: "Totals grouped by any text field.",
      },
      {
        title: "Trend",
        description: "Line charts from date-based columns.",
      },
      {
        title: "Share",
        description: "Pie charts for category contribution.",
      },
    ],
    questions: questions.length
      ? questions
      : [
          "show me total revenue by city",
          "top 5 products by revenue",
          "show revenue over time as a line chart",
          "count records by category",
        ],
  };
}

function uniqueQuestions(items) {
  return [...new Set(items.filter(Boolean))].slice(0, 8);
}
