import { describe, expect, it } from 'vitest';
import {
  createDefaultTraceParams,
  simulateAgentDag,
  traceToOtelJson,
} from './dagEngine';

describe('TraceForge multi-agent DAG simulation engine', () => {
  it('commits all 6 spans cleanly when no chaos fault is injected', () => {
    const res = simulateAgentDag({
      ...createDefaultTraceParams(),
      chaosFault: 'none',
    });
    expect(res.finalOutcome).toBe('COMMITTED');
    expect(res.spans.length).toBe(6);
    expect(res.rolledBackSteps.length).toBe(0);
    expect(res.dirtySideEffectsRemaining).toBe(6);
    expect(res.frames.length).toBeGreaterThan(10);
  });

  it('halts hallucination trap at HITL guard and performs reverse-topological rollback with zero dirty side effects', () => {
    const res = simulateAgentDag({
      ...createDefaultTraceParams(),
      chaosTargetNodeId: 'semantics',
      chaosFault: 'hallucination_trap',
      enableRollbackGuard: true,
    });
    expect(res.finalOutcome).toBe('HITL_QUARANTINED');
    expect(res.dirtySideEffectsRemaining).toBe(0);
    expect(res.rolledBackSteps.length).toBeGreaterThan(0);
    const json = JSON.parse(traceToOtelJson(res));
    expect(json.trace_id).toBe(res.traceId);
    expect(json.spans.some((s: { status: string }) => s.status === 'halted_hitl')).toBe(true);
  });

  it('leaks unrecovered corruption when rollback guard is disabled on hallucination faults', () => {
    const res = simulateAgentDag({
      ...createDefaultTraceParams(),
      chaosTargetNodeId: 'semantics',
      chaosFault: 'hallucination_trap',
      enableRollbackGuard: false,
    });
    expect(res.finalOutcome).toBe('UNRECOVERED_CORRUPTION');
    expect(res.dirtySideEffectsRemaining).toBeGreaterThan(0);
  });

  it('recovers automatically from 429 rate limit spikes when retry budget >= 1', () => {
    const res = simulateAgentDag({
      ...createDefaultTraceParams(),
      chaosTargetNodeId: 'secrets',
      chaosFault: 'rate_limit_429',
      retryBudget: 2,
    });
    expect(res.finalOutcome).toBe('RECOVERED_VIA_RETRY');
    expect(res.spans.some((s) => s.status === 'recovered')).toBe(true);
  });
});
