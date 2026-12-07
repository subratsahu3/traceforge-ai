import { useEffect, useMemo, useState } from 'react';
import {
  WORKFLOW_PRESETS,
  createDefaultTraceParams,
  simulateAgentDag,
  traceToOtelJson,
  type ChaosFaultType,
  type TraceForgeParams,
  type WorkflowPresetId,
} from './engine/dagEngine';
import { DagCanvas } from './components/DagCanvas';
import { SpanWaterfall } from './components/SpanWaterfall';

function triggerDownload(filename: string, mime: string, text: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const OUTCOME_COLOR: Record<string, string> = {
  COMMITTED: '#10b981',
  RECOVERED_VIA_RETRY: '#38bdf8',
  HITL_QUARANTINED: '#a855f7',
  SAFE_ROLLBACK: '#a855f7',
  UNRECOVERED_CORRUPTION: '#ff2a3c',
};

export default function App() {
  const [params, setParams] = useState<TraceForgeParams>(createDefaultTraceParams);
  const sim = useMemo(() => simulateAgentDag(params), [params]);

  const [tickIdx, setTickIdx] = useState<number>(sim.frames.length - 1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');

  useEffect(() => {
    setTickIdx(sim.frames.length - 1);
    setIsPlaying(false);
  }, [sim]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setTickIdx((prev) => {
        if (prev + 1 >= sim.frames.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 520);
    return () => window.clearInterval(id);
  }, [isPlaying, sim.frames.length]);

  const activeFrame = sim.frames[Math.min(tickIdx, sim.frames.length - 1)] || sim.frames[0];

  const handlePresetChange = (presetId: WorkflowPresetId) => {
    const firstCritic = WORKFLOW_PRESETS[presetId].nodes[2]?.id || WORKFLOW_PRESETS[presetId].nodes[0].id;
    setParams((p) => ({ ...p, presetId, chaosTargetNodeId: firstCritic }));
  };

  const replayFromStart = () => {
    setTickIdx(0);
    setIsPlaying(true);
  };

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2400);
  };

  const outcomeCol = OUTCOME_COLOR[sim.finalOutcome] || '#00f0ff';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <img src="emblem.png" alt="Subrat Labs Emblem" className="brand-emblem" />
          <div>
            <div className="brand-title">TraceForge AI <span style={{ color: '#00f0ff', fontSize: '0.78rem', fontFamily: 'var(--mono)' }}>v1.0 // SUBRAT LABS</span></div>
            <div className="brand-sub">Deterministic Multi-Agent DAG Flight Recorder, Chaos Injector &amp; Reverse-Topological HITL Rollback</div>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="btn primary" onClick={replayFromStart}>&#9654; Replay Time-Travel</button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              triggerDownload(`traceforge-${sim.traceId.slice(0, 8)}.otel.json`, 'application/json', traceToOtelJson(sim));
              notify('Exported OpenTelemetry GenAI Trace JSON');
            }}
          >
            Export OTel JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              navigator.clipboard?.writeText(sim.postmortemMarkdown);
              notify('Copied Incident Postmortem Markdown');
            }}
          >
            Copy Postmortem MD
          </button>
          <a href="https://github.com/subratsahu3/traceforge-ai" target="_blank" rel="noreferrer" className="btn">
            GitHub &#8599;
          </a>
        </div>
      </header>

      {toast && (
        <div style={{ padding: '8px 14px', borderRadius: 10, background: 'rgba(0, 240, 255, 0.14)', border: '1px solid #00f0ff', fontFamily: 'var(--mono)', fontSize: '0.78rem', color: '#e0f2fe' }}>
          &#10003; {toast}
        </div>
      )}

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-lbl">Final DAG Outcome</div>
          <div className="kpi-val" style={{ color: outcomeCol }}>{sim.finalOutcome}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-lbl">Unreverted Dirty Side-Effects</div>
          <div className="kpi-val" style={{ color: sim.dirtySideEffectsRemaining === 0 || sim.finalOutcome === 'COMMITTED' || sim.finalOutcome === 'RECOVERED_VIA_RETRY' ? '#10b981' : '#ff2a3c' }}>
            {sim.dirtySideEffectsRemaining} {sim.rolledBackSteps.length ? `(${sim.rolledBackSteps.length} undone)` : ''}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-lbl">Total Critical Path Latency</div>
          <div className="kpi-val" style={{ color: '#00f0ff' }}>{sim.totalDurationMs} ms</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-lbl">GenAI Token Consumption</div>
          <div className="kpi-val" style={{ color: '#c084fc' }}>{sim.totalTokens.toLocaleString()} tok</div>
        </div>
      </section>

      <section className="main-grid">
        <aside className="card">
          <div className="card-h">&#9670; Chaos &amp; Safety Controls</div>

          <div className="ctrl-group">
            <label htmlFor="preset">Agent Workflow Preset</label>
            <select
              id="preset"
              value={params.presetId}
              onChange={(e) => handlePresetChange(e.target.value as WorkflowPresetId)}
            >
              {Object.values(WORKFLOW_PRESETS).map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>

          <div className="ctrl-group">
            <label htmlFor="fault">Inject Chaos Fault</label>
            <select
              id="fault"
              value={params.chaosFault}
              onChange={(e) => setParams((p) => ({ ...p, chaosFault: e.target.value as ChaosFaultType }))}
            >
              <option value="hallucination_trap">Low-Confidence Hallucination Trap</option>
              <option value="rate_limit_429">HTTP 429 Provider Rate-Limit Spike</option>
              <option value="tool_timeout">Downstream Tool Socket Timeout</option>
              <option value="schema_drift">JSON Structured Schema Drift</option>
              <option value="none">Clean Run (No Fault Injection)</option>
            </select>
          </div>

          <div className="ctrl-group">
            <label htmlFor="target">Target Node (or click node in DAG)</label>
            <select
              id="target"
              value={params.chaosTargetNodeId}
              onChange={(e) => setParams((p) => ({ ...p, chaosTargetNodeId: e.target.value }))}
            >
              {sim.preset.nodes.map((n) => (
                <option key={n.id} value={n.id}>{n.label} ({n.model})</option>
              ))}
            </select>
          </div>

          <div className="toggle-row">
            <span>Reverse-Topological Rollback + HITL</span>
            <input
              type="checkbox"
              checked={params.enableRollbackGuard}
              onChange={(e) => setParams((p) => ({ ...p, enableRollbackGuard: e.target.checked }))}
            />
          </div>

          <div className="ctrl-group">
            <label>
              <span>Retry Budget</span>
              <strong style={{ color: '#00f0ff', fontFamily: 'var(--mono)' }}>{params.retryBudget}</strong>
            </label>
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={params.retryBudget}
              onChange={(e) => setParams((p) => ({ ...p, retryBudget: Number(e.target.value) }))}
            />
          </div>

          <div className="ctrl-group">
            <label>
              <span>HITL Confidence Gate Floor</span>
              <strong style={{ color: '#c084fc', fontFamily: 'var(--mono)' }}>{params.hitlConfidenceFloor.toFixed(2)}</strong>
            </label>
            <input
              type="range"
              min={0.5}
              max={0.95}
              step={0.05}
              value={params.hitlConfidenceFloor}
              onChange={(e) => setParams((p) => ({ ...p, hitlConfidenceFloor: Number(e.target.value) }))}
            />
          </div>

          <button
            type="button"
            className="btn danger"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={() => setParams((p) => ({ ...p, seed: p.seed + 7 }))}
          >
            Reseed Deterministic Jitter (#{params.seed})
          </button>
        </aside>

        <div className="card">
          <div className="card-h">&#9670; Live Agent Execution DAG — {sim.preset.title}</div>
          <DagCanvas
            nodes={sim.preset.nodes}
            nodeStates={activeFrame.nodeStates}
            activeNodeId={activeFrame.activeNodeId}
            chaosTargetNodeId={params.chaosTargetNodeId}
            hasChaosFault={params.chaosFault !== 'none'}
            onSelectChaosNode={(id) => setParams((p) => ({ ...p, chaosTargetNodeId: id }))}
          />

          <div className="scrubber-bar">
            <div className="scrubber-top">
              <span>
                FRAME <strong style={{ color: '#00f0ff' }}>{activeFrame.tick + 1}/{sim.frames.length}</strong> &middot;{' '}
                t = {activeFrame.elapsedMs} ms
              </span>
              <span
                style={{
                  color:
                    activeFrame.eventSeverity === 'error'
                      ? '#ff2a3c'
                      : activeFrame.eventSeverity === 'warn'
                      ? '#facc15'
                      : activeFrame.eventSeverity === 'success'
                      ? '#34d399'
                      : '#cbd5e1',
                }}
              >
                {activeFrame.eventTitle}
              </span>
            </div>
            <input
              type="range"
              aria-label="Time-Travel Snapshot Scrubber"
              min={0}
              max={Math.max(0, sim.frames.length - 1)}
              value={tickIdx}
              onChange={(e) => {
                setIsPlaying(false);
                setTickIdx(Number(e.target.value));
              }}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={() => { setIsPlaying(false); setTickIdx((t) => Math.max(0, t - 1)); }}>&#9664; Prev Tick</button>
              <button type="button" className="btn" onClick={() => setIsPlaying((p) => !p)}>{isPlaying ? 'Pause' : 'Play Sequence'}</button>
              <button type="button" className="btn" onClick={() => { setIsPlaying(false); setTickIdx((t) => Math.min(sim.frames.length - 1, t + 1)); }}>Next Tick &#9654;</button>
            </div>
          </div>
        </div>
      </section>

      <section className="bottom-grid">
        <div className="card">
          <div className="card-h">&#9670; OpenTelemetry GenAI Span Waterfall (Trace {sim.traceId.slice(0, 12)})</div>
          <SpanWaterfall spans={sim.spans} totalDurationMs={sim.totalDurationMs} />
        </div>

        <div className="card">
          <div className="card-h">&#9670; Snapshot Memory State Ledger (Tick #{activeFrame.tick + 1})</div>
          <pre className="ledger-pre">{JSON.stringify(activeFrame.stateLedger, null, 2)}</pre>
        </div>
      </section>
    </div>
  );
}
