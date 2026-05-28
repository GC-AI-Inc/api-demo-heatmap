// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ContractRisk {
  severity: "high" | "medium" | "low";
  category: string;
  clause: string;
  issue: string;
  redline: string;
}

interface FileResponse {
  id: string;
  name: string;
  status: "pending" | "processing" | "ready" | "failed";
}

interface JobResponse<T> {
  job_id: string;
  kind: string;
  status: "pending" | "running" | "succeeded" | "failed" | "canceled";
  result: T | null;
  error: { code: string; message: string } | null;
  created_at: string;
  completed_at: string | null;
}

interface ChatResult {
  result: string;
  chat_id: string;
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

const API_BASE = "/api/external/v1";

async function apiRequest(
  apiKey: string,
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: apiKey,
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string }).error ??
        `API error ${res.status}: ${res.statusText}`,
    );
  }
  return res;
}

export async function validateApiKey(apiKey: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/folders?limit=1`, {
      headers: { Authorization: apiKey },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function uploadFile(
  apiKey: string,
  file: File,
): Promise<FileResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/files`, {
    method: "POST",
    headers: { Authorization: apiKey },
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string }).error ??
        `Upload failed: ${res.status} ${res.statusText}`,
    );
  }
  const uploaded: FileResponse = await res.json();
  return waitForFile(apiKey, uploaded.id);
}

async function waitForFile(
  apiKey: string,
  fileId: string,
): Promise<FileResponse> {
  for (let i = 0; i < 60; i++) {
    const res = await apiRequest(apiKey, `/files/${fileId}`);
    const file: FileResponse = await res.json();
    if (file.status === "ready") return file;
    if (file.status === "failed") throw new Error("File processing failed");
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Timed out waiting for file processing");
}

const ANALYSIS_PROMPT = `Analyze this contract for legal risks. Return a JSON array of risk objects.

Each risk object must have exactly these fields:
- "severity": "high", "medium", or "low"
- "category": a short label (e.g. "Liability", "Termination", "IP", "Data Privacy", "Indemnification")
- "clause": the section or clause reference (e.g. "Section 7.1", "Clause 4(b)")
- "issue": a one-sentence description of the risk
- "redline": a one-sentence suggested revision

Return ONLY the JSON array, no other text. Example format:
[{"severity":"high","category":"Liability","clause":"Section 5.2","issue":"Unlimited liability exposure","redline":"Cap liability at 12 months of fees paid"}]`;

export async function analyzeContract(
  apiKey: string,
  fileId: string,
): Promise<ContractRisk[]> {
  const res = await apiRequest(apiKey, "/chat/completions?wait=0", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: ANALYSIS_PROMPT,
      file_ids: [fileId],
    }),
  });
  const job: JobResponse<ChatResult> = await res.json();
  if (job.status === "failed") {
    throw new Error(job.error?.message ?? "Analysis failed");
  }
  return waitForAnalysis(apiKey, job.job_id);
}

async function waitForAnalysis(
  apiKey: string,
  jobId: string,
): Promise<ContractRisk[]> {
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const res = await apiRequest(apiKey, `/jobs/${jobId}`);
    const job: JobResponse<ChatResult> = await res.json();
    if (job.status === "succeeded" && job.result) {
      return parseRisks(job.result.result);
    }
    if (job.status === "failed") {
      throw new Error(job.error?.message ?? "Analysis failed");
    }
  }
  throw new Error("Timed out waiting for analysis");
}

function parseRisks(text: string): ContractRisk[] {
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("Could not parse risk analysis response");
  return JSON.parse(jsonMatch[0]);
}
