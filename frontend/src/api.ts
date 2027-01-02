export type Scope = "PUBLIC" | "PRIVATE_RESEARCH" | "CLASSROOM";
export type Source = {
  id: string;
  title: string;
  kind: string;
  body: string;
  origin: string | null;
  warnings?: string[];
  policy: Record<Scope, boolean>;
};
export type Proof = { valid: string[]; roots: string[]; stamp: string };
export type Claim = {
  id: string;
  label: string;
  text: string;
  review: string;
  supports: {
    id: string;
    members: { id: string; quote: string; start: number; end: number }[];
  }[];
};
export type Artifact = {
  id: string;
  kind: string;
  body: string;
  status: string;
  generation: number;
  scope: Scope;
  proofs: Record<string, Proof>;
  parent: string;
};
export type Impact = {
  nodes: number;
  edges: number;
  supports: number;
  retained: string[];
  restored: string[];
  blocked: string[];
  replaced: string[];
  artifacts: Record<string, string>;
  changes: Record<string, { before: Proof; after: Proof }>;
};
export type Trace = {
  base: number;
  edition: number;
  source_id: string;
  views: Partial<Record<Scope, Impact>>;
  cache: number;
  cache_total?: number;
  cache_preserved?: number;
  audit_ran?: boolean;
  allowed: boolean;
  epoch: number;
  at: string;
  ms: number;
  action: string;
};
export type Report = {
  epoch: number;
  at: string;
  passed: number;
  negative: number;
  leaks: number;
  expected: number;
  retained: number;
  mixed: number;
  mixed_total: number;
  over_refusal: number;
  median_ms: number;
  calls: number;
  cases: {
    category: string;
    name: string;
    actual: string;
    expected: string;
    passed: boolean;
    ms: number;
  }[];
};
export type Bench = {
  at: string;
  seed: number;
  machine: string;
  events: number;
  calls: number;
  rows: {
    size: number;
    incremental_ms: number;
    incremental_p95: number;
    full_ms: number;
    full_p95: number;
    nodes: number;
    total_nodes: number;
    mismatches: number;
    false_approvals: number;
    supports: number;
    changed: number;
  }[];
  commits?: {
    stage: string;
    ms: number;
    cache_cleared: number;
    cache_total: number;
    cache_preserved: number;
  }[];
  document: { naive: number; grounded: number };
  filters?: Record<
    string,
    {
      strategy: string;
      leaked: number;
      private: number;
      retained: number;
      public: number;
    }[]
  >;
};
export type Data = {
  epoch: number;
  edition: number;
  sources: Record<string, Source>;
  claims: Record<string, Claim>;
  views: Record<Scope, Record<string, Proof>>;
  artifacts: Artifact[];
  events: Trace[];
  interview: string;
  newspaper: string;
  audit: Report | null;
  benchmark: Bench | null;
};
export type Me = {
  role: string | null;
  mode: string;
  epoch: number;
  edition: number;
};
export type Answer = {
  answer: string;
  sentences: { text: string; sources: { id: string; title: string }[] }[];
  authorized_citations: { id: string; title: string }[];
  answer_status: string;
  policy_epoch: number;
  mode: string;
  route?: string;
  latency_ms: number;
  cached: boolean;
  model_calls: number;
  reported_tokens: number | null;
  scope: Scope;
};
export type Comparison = {
  question: string;
  answers: number;
  leaked: number;
  lost: number;
  stages: {
    title: string;
    note: string;
    cells: {
      audience: string;
      status: string;
      sentences: { text: string; sources: string[]; change: string | null }[];
      withheld: { text: string; sources: string[] }[];
    }[];
  }[];
};
export type Work = (
  job: () => Promise<void>,
  success?: string,
) => Promise<void>;
export async function api<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch("/api/" + url, {
    cache: "no-store",
    signal: AbortSignal.timeout(url === "auth/me" ? 4500 : 45000),
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Revoke": "1" },
          body: JSON.stringify(body),
        }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "Request failed");
  return data;
}
export const scopes: Scope[] = ["PUBLIC", "PRIVATE_RESEARCH", "CLASSROOM"];
export const scopeName = (s: Scope) =>
  ({ PUBLIC: "Public", PRIVATE_RESEARCH: "Research", CLASSROOM: "Classroom" })[
    s
  ];
export const date = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
