export type WorkflowPresetId = 'pr_security' | 'paper_synth' | 'speclab_forensics';
export type ChaosFaultType = 'none' | 'rate_limit_429' | 'schema_drift' | 'hallucination_trap' | 'tool_timeout';
export type NodeExecState = 'PENDING' | 'RUNNING' | 'COMMITTED' | 'RETRYING' | 'ROLLED_BACK' | 'HITL_PAUSED' | 'FAILED';

export interface AgentDagNodeSpec {
  id: string;
  label: string;
  role: 'router' | 'tool' | 'critic' | 'hitl_gate' | 'publisher';
  op: 'gen_ai.invoke_agent' | 'gen_ai.execute_tool' | 'hitl.policy_check';
  model: string;
  x: number; // normalized 0..1000 SVG stage
  y: number; // normalized 0..420 SVG stage
  deps: string[];
  baseLatencyMs: number;
  baseTokens: number;
  compensateAction: string;
}

export interface WorkflowPreset {
  id: WorkflowPresetId;
  title: string;
  subtitle: string;
  nodes: AgentDagNodeSpec[];
}

export const WORKFLOW_PRESETS: Record<WorkflowPresetId, WorkflowPreset> = {
  pr_security: {
    id: 'pr_security',
    title: 'Autonomous PR Security & Spec Guard',
    subtitle: 'GitHub Diff -> AST Scan -> Frontier Critique -> HITL Merge Gate',
    nodes: [
      { id: 'ingest', label: 'Ingest Diff', role: 'router', op: 'gen_ai.execute_tool', model: 'tree-sitter-v2', x: 110, y: 210, deps: [], baseLatencyMs: 38, baseTokens: 640, compensateAction: 'Discard parsed AST cache' },
      { id: 'secrets', label: 'Secret & CVE Scan', role: 'tool', op: 'gen_ai.execute_tool', model: 'semgrep-local', x: 325, y: 110, deps: ['ingest'], baseLatencyMs: 82, baseTokens: 1120, compensateAction: 'Revoke ephemeral scan lease' },
      { id: 'semantics', label: 'Logic Spec Analyzer', role: 'critic', op: 'gen_ai.invoke_agent', model: 'gemini-2.5-flash', x: 325, y: 310, deps: ['ingest'], baseLatencyMs: 195, baseTokens: 2840, compensateAction: 'Drop speculative AST annotations' },
      { id: 'patch_gen', label: 'Patch Synthesizer', role: 'critic', op: 'gen_ai.invoke_agent', model: 'llama-3.3-70b', x: 560, y: 210, deps: ['secrets', 'semantics'], baseLatencyMs: 260, baseTokens: 3920, compensateAction: 'Revert staged git patch branch' },
      { id: 'hitl_gate', label: 'HITL Policy Gate', role: 'hitl_gate', op: 'hitl.policy_check', model: 'policy-engine-v1', x: 760, y: 210, deps: ['patch_gen'], baseLatencyMs: 28, baseTokens: 320, compensateAction: 'Lock PR auto-merge webhook' },
      { id: 'commit_pr', label: 'Sign & Publish Check', role: 'publisher', op: 'gen_ai.execute_tool', model: 'gh-checks-api', x: 925, y: 210, deps: ['hitl_gate'], baseLatencyMs: 65, baseTokens: 480, compensateAction: 'Withdraw draft GitHub check run' },
    ],
  },
  paper_synth: {
    id: 'paper_synth',
    title: 'Scientific Literature & Preprint Pipeline',
    subtitle: 'EuropePMC Fetch -> Hypergraph Index -> Draft -> Citation Audit',
    nodes: [
      { id: 'query_lit', label: 'Fetch Corpus', role: 'tool', op: 'gen_ai.execute_tool', model: 'europepmc-rest', x: 110, y: 210, deps: [], baseLatencyMs: 110, baseTokens: 980, compensateAction: 'Purge unverified corpus cache' },
      { id: 'wl_kernel', label: 'ISOMORPH Graph Match', role: 'tool', op: 'gen_ai.execute_tool', model: 'wl-kernel-hnsw', x: 335, y: 110, deps: ['query_lit'], baseLatencyMs: 74, baseTokens: 1540, compensateAction: 'Restore prior NanoHNSW index' },
      { id: 'draft_sec', label: 'Synthesize Methods', role: 'critic', op: 'gen_ai.invoke_agent', model: 'gemini-2.5-pro', x: 335, y: 310, deps: ['query_lit'], baseLatencyMs: 310, baseTokens: 4250, compensateAction: 'Clear unverified LaTeX section' },
      { id: 'cite_audit', label: 'Citation Grounding', role: 'critic', op: 'gen_ai.invoke_agent', model: 'doi-verifier', x: 580, y: 210, deps: ['wl_kernel', 'draft_sec'], baseLatencyMs: 145, baseTokens: 1860, compensateAction: 'Flag ungrounded BibTeX keys' },
      { id: 'hitl_sign', label: 'Author Sign-Off', role: 'hitl_gate', op: 'hitl.policy_check', model: 'scholar-policy', x: 785, y: 210, deps: ['cite_audit'], baseLatencyMs: 24, baseTokens: 290, compensateAction: 'Hold Zenodo DOI minting' },
      { id: 'pdf_export', label: 'Build PDF + BibTeX', role: 'publisher', op: 'gen_ai.execute_tool', model: 'typst-pdf-core', x: 930, y: 210, deps: ['hitl_sign'], baseLatencyMs: 92, baseTokens: 520, compensateAction: 'Delete staging preprint bundle' },
    ],
  },
  speclab_forensics: {
    id: 'speclab_forensics',
    title: 'SpecLab Spectral Forensics Agents',
    subtitle: 'CSV Ingest -> AsLS Baseline -> Peak Match -> Chemical Dossier',
    nodes: [
      { id: 'load_csv', label: 'Ingest IR/Raman', role: 'tool', op: 'gen_ai.execute_tool', model: 'speclab-io-0.2', x: 110, y: 210, deps: [], baseLatencyMs: 22, baseTokens: 410, compensateAction: 'Close spectral stream buffer' },
      { id: 'asls_fit', label: 'AsLS De-Fluoresce', role: 'tool', op: 'gen_ai.execute_tool', model: 'scipy-banded-sparse', x: 330, y: 110, deps: ['load_csv'], baseLatencyMs: 49, baseTokens: 760, compensateAction: 'Revert baseline vector array' },
      { id: 'savgol', label: 'Savitzky-Golay', role: 'tool', op: 'gen_ai.execute_tool', model: 'scipy-signal', x: 330, y: 310, deps: ['load_csv'], baseLatencyMs: 36, baseTokens: 690, compensateAction: 'Restore unfiltered intensities' },
      { id: 'chem_id', label: 'Peak Assignment', role: 'critic', op: 'gen_ai.invoke_agent', model: 'gemini-2.5-flash', x: 575, y: 210, deps: ['asls_fit', 'savgol'], baseLatencyMs: 185, baseTokens: 2980, compensateAction: 'Clear tentative peak labels' },
      { id: 'qc_gate', label: 'SNR Compliance Gate', role: 'hitl_gate', op: 'hitl.policy_check', model: 'usp-qc-validator', x: 780, y: 210, deps: ['chem_id'], baseLatencyMs: 19, baseTokens: 240, compensateAction: 'Quarantine low-SNR batch certificate' },
      { id: 'pub_report', label: 'Emit Lab Dossier', role: 'publisher', op: 'gen_ai.execute_tool', model: 'speclab-exporter', x: 928, y: 210, deps: ['qc_gate'], baseLatencyMs: 54, baseTokens: 610, compensateAction: 'Void signed analytical report' },
    ],
  },
};

export interface TraceForgeParams {
  presetId: WorkflowPresetId;
  chaosTargetNodeId: string;
  chaosFault: ChaosFaultType;
  enableRollbackGuard: boolean;
  retryBudget: number; // 0..3
  hitlConfidenceFloor: number; // 0.50..0.95
  seed: number;
}

export interface OTelSpanRecord {
  spanId: string;
  parentSpanId: string | null;
  nodeId: string;
  label: string;
  op: AgentDagNodeSpec['op'];
  model: string;
  startMs: number;
  endMs: number;
  durationMs: number;
  tokensUsed: number;
  confidence: number;
  status: 'ok' | 'error' | 'recovered' | 'rolled_back' | 'halted_hitl';
  note: string;
}

export interface SnapshotFrame {
  tick: number;
  elapsedMs: number;
  activeNodeId: string;
  eventTitle: string;
  eventSeverity: 'info' | 'warn' | 'error' | 'success';
  nodeStates: Record<string, NodeExecState>;
  stateLedger: Record<string, string>;
  dirtySideEffects: number;
  rolledBackCount: number;
}

export interface TraceSimulationResult {
  traceId: string;
  preset: WorkflowPreset;
  params: TraceForgeParams;
  finalOutcome: 'COMMITTED' | 'RECOVERED_VIA_RETRY' | 'SAFE_ROLLBACK' | 'HITL_QUARANTINED' | 'UNRECOVERED_CORRUPTION';
  totalDurationMs: number;
  totalTokens: number;
  dirtySideEffectsRemaining: number;
  rolledBackSteps: string[];
  spans: OTelSpanRecord[];
  frames: SnapshotFrame[];
  postmortemMarkdown: string;
}

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDefaultTraceParams(): TraceForgeParams {
  return {
    presetId: 'pr_security',
    chaosTargetNodeId: 'semantics',
    chaosFault: 'hallucination_trap',
    enableRollbackGuard: true,
    retryBudget: 1,
    hitlConfidenceFloor: 0.78,
    seed: 202612,
  };
}

function toHex(n: number, len: number): string {
  return (n >>> 0).toString(16).padStart(len, '0').slice(-len);
}

function faultLabel(f: ChaosFaultType): string {
  switch (f) {
    case 'rate_limit_429': return 'HTTP 429 Provider Rate-Limit Spike';
    case 'schema_drift': return 'Structured JSON Output Schema Drift';
    case 'hallucination_trap': return 'Low-Confidence Hallucinated Tool Call';
    case 'tool_timeout': return 'Downstream Sandbox Socket Timeout';
    default: return 'None';
  }
}

export function simulateAgentDag(raw: TraceForgeParams): TraceSimulationResult {
  const preset = WORKFLOW_PRESETS[raw.presetId] ?? WORKFLOW_PRESETS.pr_security;
  const retryBudget = Math.round(clamp(raw.retryBudget, 0, 3));
  const hitlFloor = clamp(raw.hitlConfidenceFloor, 0.5, 0.95);
  const rand = mulberry32(raw.seed || 202612);
  const traceId = `${toHex(raw.seed, 8)}${toHex(Math.floor(rand() * 1e9), 8)}${toHex(preset.nodes.length * 997, 8)}${toHex(Math.floor(rand() * 1e9), 8)}`;
  const rootSpanId = toHex(Math.floor(rand() * 0xffffffff), 16);

  const nodeStates: Record<string, NodeExecState> = {};
  const stateLedger: Record<string, string> = {
    workflow: preset.id,
    guard_mode: raw.enableRollbackGuard ? 'REVERSE_TOPOLOGICAL_UNDO' : 'UNPROTECTED',
    hitl_threshold: hitlFloor.toFixed(2),
  };
  for (const n of preset.nodes) nodeStates[n.id] = 'PENDING';

  const frames: SnapshotFrame[] = [];
  const spans: OTelSpanRecord[] = [];
  const committedOrder: AgentDagNodeSpec[] = [];
  const rolledBackSteps: string[] = [];

  let clockMs = 0;
  let totalTokens = 0;
  let dirtySideEffects = 0;
  let tick = 0;

  const pushFrame = (activeNodeId: string, eventTitle: string, eventSeverity: SnapshotFrame['eventSeverity']) => {
    frames.push({
      tick: tick++,
      elapsedMs: Number(clockMs.toFixed(1)),
      activeNodeId,
      eventTitle,
      eventSeverity,
      nodeStates: { ...nodeStates },
      stateLedger: { ...stateLedger },
      dirtySideEffects,
      rolledBackCount: rolledBackSteps.length,
    });
  };

  pushFrame(preset.nodes[0].id, 'Initialized TraceForge Root Span & Snapshot Checkpoints', 'info');

  let abortedDownstream = false;
  let recoveredByRetry = false;
  let quarantinedAtHitl = false;

  for (const node of preset.nodes) {
    if (abortedDownstream) break;

    nodeStates[node.id] = 'RUNNING';
    pushFrame(node.id, `Dispatching ${node.label} (${node.model})`, 'info');

    const jitter = 0.85 + rand() * 0.32;
    let duration = Math.round(node.baseLatencyMs * jitter);
    let tokens = Math.round(node.baseTokens * (0.9 + rand() * 0.22));
    let confidence = Number((0.86 + rand() * 0.12).toFixed(3));
    const spanId = toHex(Math.floor(rand() * 0xffffffff), 16);

    const hasChaos = raw.chaosFault !== 'none' && raw.chaosTargetNodeId === node.id;

    if (hasChaos) {
      if (raw.chaosFault === 'hallucination_trap') confidence = Number((hitlFloor - 0.24).toFixed(3));
      const canRecoverOnRetry = raw.chaosFault === 'rate_limit_429' || raw.chaosFault === 'tool_timeout';

      if (canRecoverOnRetry && retryBudget >= 1) {
        nodeStates[node.id] = 'RETRYING';
        const backoffMs = 95;
        clockMs += duration + backoffMs;
        totalTokens += Math.round(tokens * 1.25);
        pushFrame(node.id, `${faultLabel(raw.chaosFault)} — exponential backoff retry succeeded`, 'warn');

        nodeStates[node.id] = 'COMMITTED';
        committedOrder.push(node);
        dirtySideEffects += 1;
        stateLedger[`node:${node.id}`] = `RECOVERED_OK (conf=${confidence})`;
        recoveredByRetry = true;
        spans.push({
          spanId,
          parentSpanId: rootSpanId,
          nodeId: node.id,
          label: node.label,
          op: node.op,
          model: node.model,
          startMs: Number((clockMs - duration - backoffMs).toFixed(1)),
          endMs: Number(clockMs.toFixed(1)),
          durationMs: duration + backoffMs,
          tokensUsed: Math.round(tokens * 1.25),
          confidence,
          status: 'recovered',
          note: `Recovered after ${faultLabel(raw.chaosFault)}`,
        });
        pushFrame(node.id, `Committed ${node.label} after deterministic retry`, 'success');
        continue;
      }

      if (raw.chaosFault === 'hallucination_trap') {
        clockMs += duration;
        totalTokens += tokens;
        stateLedger[`node:${node.id}`] = `LOW_CONFIDENCE (conf=${confidence} < ${hitlFloor.toFixed(2)})`;
        if (raw.enableRollbackGuard) {
          nodeStates[node.id] = 'HITL_PAUSED';
          quarantinedAtHitl = true;
          abortedDownstream = true;
          spans.push({
            spanId,
            parentSpanId: rootSpanId,
            nodeId: node.id,
            label: node.label,
            op: node.op,
            model: node.model,
            startMs: Number((clockMs - duration).toFixed(1)),
            endMs: Number(clockMs.toFixed(1)),
            durationMs: duration,
            tokensUsed: tokens,
            confidence,
            status: 'halted_hitl',
            note: `Blocked by HITL guard: conf ${confidence} < floor ${hitlFloor.toFixed(2)}`,
          });
          pushFrame(node.id, `HITL Circuit Breaker tripped on ${node.label} (conf ${confidence} < ${hitlFloor.toFixed(2)})`, 'warn');
          break;
        }
      } else {
        // Unrecoverable fault after exhausting retries (schema_drift or retryBudget === 0)
        clockMs += duration;
        totalTokens += tokens;
        nodeStates[node.id] = 'FAILED';
        stateLedger[`node:${node.id}`] = `FAULT: ${raw.chaosFault}`;
        spans.push({
          spanId,
          parentSpanId: rootSpanId,
          nodeId: node.id,
          label: node.label,
          op: node.op,
          model: node.model,
          startMs: Number((clockMs - duration).toFixed(1)),
          endMs: Number(clockMs.toFixed(1)),
          durationMs: duration,
          tokensUsed: tokens,
          confidence,
          status: 'error',
          note: faultLabel(raw.chaosFault),
        });
        pushFrame(node.id, `Critical fault on ${node.label}: ${faultLabel(raw.chaosFault)}`, 'error');
        abortedDownstream = true;
        break;
      }
    }

    // Normal or unguarded progression
    const startMs = clockMs;
    clockMs += duration;
    totalTokens += tokens;
    nodeStates[node.id] = 'COMMITTED';
    committedOrder.push(node);
    dirtySideEffects += 1;
    stateLedger[`node:${node.id}`] = `COMMITTED (conf=${confidence})`;
    spans.push({
      spanId,
      parentSpanId: rootSpanId,
      nodeId: node.id,
      label: node.label,
      op: node.op,
      model: node.model,
      startMs: Number(startMs.toFixed(1)),
      endMs: Number(clockMs.toFixed(1)),
      durationMs: duration,
      tokensUsed: tokens,
      confidence,
      status: hasChaos && !raw.enableRollbackGuard ? 'error' : 'ok',
      note: hasChaos ? `Propagated unguarded ${faultLabel(raw.chaosFault)} downstream` : 'Clean execution span',
    });
    pushFrame(
      node.id,
      hasChaos ? `WARNING: Propagated corrupted state from ${node.label}` : `Committed ${node.label} (${duration} ms)`,
      hasChaos ? 'warn' : 'success'
    );
  }

  // Reverse-topological rollback if aborted & rollback guard is enabled
  let finalOutcome: TraceSimulationResult['finalOutcome'] = 'COMMITTED';
  if (abortedDownstream && raw.enableRollbackGuard) {
    for (let i = committedOrder.length - 1; i >= 0; i--) {
      const rev = committedOrder[i];
      nodeStates[rev.id] = 'ROLLED_BACK';
      rolledBackSteps.push(rev.id);
      dirtySideEffects = Math.max(0, dirtySideEffects - 1);
      delete stateLedger[`node:${rev.id}`];
      stateLedger[`rollback:${rev.id}`] = rev.compensateAction;
      clockMs += 14;
      pushFrame(rev.id, `Reverse-Topological Undo: ${rev.compensateAction}`, 'info');
    }
    finalOutcome = quarantinedAtHitl ? 'HITL_QUARANTINED' : 'SAFE_ROLLBACK';
  } else if (abortedDownstream && !raw.enableRollbackGuard) {
    finalOutcome = 'UNRECOVERED_CORRUPTION';
  } else if (!raw.enableRollbackGuard && raw.chaosFault === 'hallucination_trap') {
    finalOutcome = 'UNRECOVERED_CORRUPTION';
  } else if (recoveredByRetry) {
    finalOutcome = 'RECOVERED_VIA_RETRY';
  }

  const postmortemMarkdown = [
    `# TraceForge Incident & Flight Report — \`${traceId.slice(0, 12)}\``,
    `- **Workflow:** ${preset.title}`,
    `- **Final Outcome:** \`${finalOutcome}\``,
    `- **Total Latency / Token Burn:** ${clockMs.toFixed(1)} ms · ${totalTokens} tokens`,
    `- **Unreverted Side Effects:** ${dirtySideEffects} | **Rolled-Back Steps:** ${rolledBackSteps.length ? rolledBackSteps.join(' -> ') : 'None'}`,
    '',
    '## Span Timeline',
    '| Step | Op | Duration (ms) | Tokens | Confidence | Status |',
    '|---|---|---:|---:|---:|---|',
    ...spans.map(
      (s) => `| ${s.label} | \`${s.op}\` | ${s.durationMs} | ${s.tokensUsed} | ${s.confidence.toFixed(2)} | \`${s.status}\` |`
    ),
  ].join('\n');

  return {
    traceId,
    preset,
    params: { ...raw, retryBudget, hitlConfidenceFloor: hitlFloor },
    finalOutcome,
    totalDurationMs: Number(clockMs.toFixed(1)),
    totalTokens,
    dirtySideEffectsRemaining: dirtySideEffects,
    rolledBackSteps,
    spans,
    frames,
    postmortemMarkdown,
  };
}

export function traceToOtelJson(res: TraceSimulationResult): string {
  return JSON.stringify(
    {
      resource: { 'service.name': 'traceforge-ai', 'org.name': 'Subrat Labs', 'workflow.id': res.preset.id },
      trace_id: res.traceId,
      outcome: res.finalOutcome,
      total_duration_ms: res.totalDurationMs,
      total_tokens: res.totalTokens,
      spans: res.spans,
    },
    null,
    2
  );
}
