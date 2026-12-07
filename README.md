# TraceForge AI — Multi-Agent Flight Recorder & Time-Travel Chaos Debugger

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-Subrat_Labs-00f0ff?style=for-the-badge&logo=githubpages&logoColor=04050b)](https://subratsahu3.github.io/traceforge-ai/)
[![Vitest](https://img.shields.io/badge/Unit_Tests-Passing-10b981?style=for-the-badge&logo=vitest&logoColor=white)](./src/engine/dagEngine.test.ts)
[![Subrat Labs](https://img.shields.io/badge/DEV.to-Subrat_Labs-0A0A0A?style=for-the-badge&logo=devdotto&logoColor=white)](https://dev.to/subratlabs)

**TraceForge AI** is a zero-backend, deterministic **multi-agent DAG flight recorder, chaos fault injector, OpenTelemetry GenAI span profiler, and reverse-topological HITL rollback debugger** built with React 19, TypeScript, and Vite 6 under **Subrat Labs** (`@subratsahu3`).

---

## Why TraceForge AI?
During hackathons and rapid prototyping, multi-agent LLM workflows fail in three costly ways:
1. Silent low-confidence hallucinations propagate downstream and corrupt external webhooks or git branches.
2. Transient `HTTP 429` rate limits and tool timeouts crash pipelines without deterministic retry budgeting.
3. Developers lack tick-by-tick time-travel state visibility to pinpoint *which agent node* mutated shared memory right before failure.

TraceForge AI lets engineers inject realistic chaos directly on any node of three real-world workflow DAGs and watch **HITL Confidence Gating + Reverse-Topological Rollback** unwind side effects down to **0 dirty mutations** in milliseconds inside the browser.

## Core Capabilities
- **3 Real Multi-Agent Workflows**: *Autonomous PR Security Guard*, *Scientific Literature & Preprint Pipeline*, and *SpecLab Spectral Forensics Agents*.
- **Chaos Fault Injector**: Toggle `Hallucination Trap`, `HTTP 429 Rate Limit`, `Downstream Timeout`, or `JSON Schema Drift` onto any clicked DAG node.
- **Time-Travel Snapshot Debugger**: Scrub backward and forward frame-by-frame across committed nodes, HITL circuit-breaker halts, and compensating undo rollbacks.
- **OpenTelemetry GenAI & Postmortem Exporters**: 1-click export of W3C/OTel `gen_ai.*` span trees (`.otel.json`) and formatted Markdown incident reports.

## Local Development & Tests
```bash
npm install
npm test
npm run build
```

Built by **Subrat Sahu** ([@subratsahu3](https://github.com/subratsahu3)) · [Subrat Labs Portfolio](https://subratsahu3.github.io/)
