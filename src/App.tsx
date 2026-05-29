import { useCallback, useEffect, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { validateApiKey, uploadFile, analyzeContract } from "./api";
import type { ContractRisk } from "./api";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

// ---------------------------------------------------------------------------
// FileUpload
// ---------------------------------------------------------------------------

function FileUpload({
  onFileSelected,
  disabled,
}: {
  onFileSelected: (file: File) => void;
  disabled: boolean;
}) {
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected],
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`flex w-full max-w-md flex-col items-center rounded-lg border-2 border-dashed p-12 transition-colors ${dragOver ? "border-accent bg-accent/5" : "border-border"
        } ${disabled ? "pointer-events-none opacity-50" : "cursor-pointer hover:border-ink-muted"}`}
      onClick={() => {
        if (!disabled) document.getElementById("file-input")?.click();
      }}
    >
      <svg
        className="mb-3 size-8 text-ink-muted"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
        />
      </svg>
      <p className="text-sm text-ink-secondary">
        Drop a contract here, or{" "}
        <span className="font-medium text-accent">browse</span>
      </p>
      <p className="mt-1 text-xs text-ink-muted">PDF</p>
      <input
        id="file-input"
        type="file"
        accept=".pdf"
        onChange={handleChange}
        className="hidden"
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// DocumentPreview
// ---------------------------------------------------------------------------

function DocumentPreview({ file }: { file: File }) {
  const [numPages, setNumPages] = useState(0);

  return (
    <div className="w-full overflow-hidden rounded-lg border border-border-light bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-border-light px-4 py-2">
        <span className="text-sm text-ink-secondary">{file.name}</span>
        <span className="text-xs text-ink-muted">
          {(file.size / 1024).toFixed(0)} KB
        </span>
      </div>
      <div className="max-h-96 overflow-y-auto">
        <Document file={file} onLoadSuccess={({ numPages: n }) => setNumPages(n)}>
          {Array.from({ length: numPages }, (_, i) => (
            <Page key={i + 1} pageNumber={i + 1} width={700} />
          ))}
        </Document>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// RiskHeatmap
// ---------------------------------------------------------------------------

const severityStyles = {
  high: {
    border: "border-l-severity-high",
    badge: "bg-severity-high-bg text-severity-high",
    label: "High",
  },
  medium: {
    border: "border-l-severity-medium",
    badge: "bg-severity-medium-bg text-severity-medium",
    label: "Medium",
  },
  low: {
    border: "border-l-severity-low",
    badge: "bg-severity-low-bg text-severity-low",
    label: "Low",
  },
};

function SeveritySummary({ risks }: { risks: ContractRisk[] }) {
  const counts = { high: 0, medium: 0, low: 0 };
  for (const r of risks) counts[r.severity]++;

  return (
    <div className="flex gap-2 text-xs">
      {(["high", "medium", "low"] as const).map((level) =>
        counts[level] > 0 ? (
          <span
            key={level}
            className={`rounded px-1.5 py-0.5 font-medium ${severityStyles[level].badge}`}
          >
            {counts[level]} {severityStyles[level].label}
          </span>
        ) : null,
      )}
    </div>
  );
}

function RiskHeatmap({
  risks,
  fileName,
}: {
  risks: ContractRisk[];
  fileName: string;
}) {
  const sorted = [...risks].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.severity] - order[b.severity];
  });

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-ink">Identified Risks</h2>
          <p className="text-xs text-ink-muted">{fileName}</p>
        </div>
        <SeveritySummary risks={risks} />
      </div>

      <div className="space-y-2">
        {sorted.map((risk, i) => {
          const style = severityStyles[risk.severity];
          return (
            <div
              key={i}
              className={`rounded-lg border border-border-light border-l-[3px] bg-card p-4 shadow-sm ${style.border}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium ${style.badge}`}
                >
                  {risk.category}
                </span>
                <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
                  {risk.clause}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-medium leading-snug text-ink">
                {risk.issue}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">
                {risk.redline}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

type Status =
  | { step: "idle" }
  | { step: "uploading"; fileName: string; file: File }
  | { step: "analyzing"; fileName: string; file: File }
  | { step: "done"; fileName: string; file: File; risks: ContractRisk[] }
  | { step: "error"; message: string };

const statusMessages: Record<string, string> = {
  uploading: "Uploading contract...",
  analyzing: "Analyzing risks, this may take a minute...",
};

function App() {
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem("gcai_api_key") ?? "",
  );
  const [keyValid, setKeyValid] = useState<boolean | null>(null);
  const [keyChecking, setKeyChecking] = useState(false);
  const [status, setStatus] = useState<Status>({ step: "idle" });

  const checkKey = useCallback(async (key: string) => {
    if (!key.trim()) {
      setKeyValid(null);
      return;
    }
    setKeyChecking(true);
    const valid = await validateApiKey(key.trim());
    setKeyValid(valid);
    setKeyChecking(false);
    if (valid) {
      localStorage.setItem("gcai_api_key", key.trim());
    }
  }, []);

  useEffect(() => {
    if (apiKey) checkKey(apiKey);
  }, []);

  function handleKeyChange(e: React.ChangeEvent<HTMLInputElement>) {
    setApiKey(e.target.value);
    setKeyValid(null);
  }

  async function handleFile(file: File) {
    const key = apiKey.trim();
    try {
      setStatus({ step: "uploading", fileName: file.name, file });
      const uploaded = await uploadFile(key, file);

      setStatus({ step: "analyzing", fileName: file.name, file });
      const risks = await analyzeContract(key, uploaded.id);

      setStatus({ step: "done", fileName: file.name, file, risks });
    } catch (err) {
      setStatus({
        step: "error",
        message: err instanceof Error ? err.message : "Something went wrong",
      });
    }
  }

  function reset() {
    setStatus({ step: "idle" });
  }

  const isWorking =
    status.step === "uploading" || status.step === "analyzing";

  const isReady = keyValid === true && !isWorking && status.step !== "done";

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-border bg-card px-6 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <h1 className="shrink-0 text-base font-semibold text-ink">
            Contract Risk Heatmap
          </h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              checkKey(apiKey);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={handleKeyChange}
                onBlur={() => checkKey(apiKey)}
                placeholder="Paste your GC AI API key"
                className="w-56 rounded border border-border bg-surface px-3 py-1.5 pr-8 font-mono text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
              />
              <span className="absolute top-1/2 right-2.5 -translate-y-1/2">
                {keyChecking && (
                  <span className="block size-3 animate-spin rounded-full border border-border border-t-accent" />
                )}
                {!keyChecking && keyValid === true && (
                  <span className="text-xs text-success">&#10003;</span>
                )}
                {!keyChecking && keyValid === false && (
                  <span className="text-xs text-error">&#10007;</span>
                )}
              </span>
            </div>
            <a
              href="https://app.gc.ai/settings/api"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap text-xs text-ink-muted hover:text-accent"
            >
              Get a key
            </a>
          </form>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-6 py-8">
        {keyValid === false && (
          <div className="mb-6 w-full rounded border border-error/20 bg-error-bg px-4 py-2 text-sm text-error">
            Invalid API key. Check your key in{" "}
            <a
              href="https://app.gc.ai/settings/api"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              Settings &rarr; API
            </a>
          </div>
        )}

        {!keyValid && !keyChecking && status.step === "idle" && (
          <div className="flex flex-1 flex-col items-center justify-center">
            <div className="rounded-lg border border-dashed border-border p-16 text-center">
              <p className="text-sm text-ink-secondary">
                Enter your GC AI API key above to get started
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Upload a contract and get a structured risk analysis
              </p>
            </div>
          </div>
        )}

        {isReady && status.step === "idle" && (
          <div className="flex w-full flex-1 flex-col items-center justify-center">
            <FileUpload onFileSelected={handleFile} disabled={false} />
          </div>
        )}

        {(isWorking || status.step === "done") && (
          <div className="flex w-full flex-col gap-6">
            {"file" in status && <DocumentPreview file={status.file} />}

            {isWorking && (
              <div className="flex flex-col items-center gap-3 py-8">
                <div className="size-8 animate-spin rounded-full border-2 border-border border-t-accent" />
                <p className="text-sm text-ink-secondary">
                  {statusMessages[status.step]}
                </p>
              </div>
            )}

            {status.step === "done" && (
              <>
                <RiskHeatmap risks={status.risks} fileName={status.fileName} />
                <div className="flex justify-center pb-4">
                  <button
                    onClick={reset}
                    className="rounded border border-border bg-card px-4 py-2 text-sm text-ink-secondary shadow-sm hover:bg-surface"
                  >
                    Analyze another contract
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {status.step === "error" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            <div className="rounded border border-error/20 bg-error-bg px-4 py-3 text-sm text-error">
              {status.message}
            </div>
            <button
              onClick={reset}
              className="text-sm text-accent hover:underline"
            >
              Try again
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-border px-6 py-3 text-center text-xs text-ink-muted">
        Powered by the{" "}
        <a
          href="https://docs.gc.ai/api-reference/introduction"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          GC AI API
        </a>
      </footer>
    </div>
  );
}

export default App;
