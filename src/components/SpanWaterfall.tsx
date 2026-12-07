import React from 'react';
import type { OTelSpanRecord } from '../engine/dagEngine';

interface SpanWaterfallProps {
  spans: OTelSpanRecord[];
  totalDurationMs: number;
}

const STATUS_COLOR: Record<OTelSpanRecord['status'], string> = {
  ok: '#10b981',
  recovered: '#f59e0b',
  halted_hitl: '#eab308',
  rolled_back: '#a855f7',
  error: '#ff2a3c',
};

export const SpanWaterfall: React.FC<SpanWaterfallProps> = ({ spans, totalDurationMs }) => {
  const denom = Math.max(1, totalDurationMs);

  return (
    <div className="waterfall-list">
      {spans.length === 0 ? (
        <div className="empty-note">Run or step the flight recorder to capture OpenTelemetry GenAI spans.</div>
      ) : (
        spans.map((s) => {
          const leftPct = Math.min(95, (s.startMs / denom) * 100);
          const widthPct = Math.max(4, (s.durationMs / denom) * 100);
          const col = STATUS_COLOR[s.status];
          return (
            <div key={s.spanId} className="wf-row">
              <div className="wf-meta">
                <span className="wf-name">{s.label}</span>
                <span className="wf-op">{s.op}</span>
              </div>
              <div className="wf-bar-track">
                <div
                  className="wf-bar"
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    background: `linear-gradient(90deg, ${col}, ${col}bb)`,
                    boxShadow: `0 0 12px ${col}55`,
                  }}
                />
              </div>
              <div className="wf-stats">
                <span>{s.durationMs}ms</span>
                <span>{s.tokensUsed} tok</span>
                <span style={{ color: col, fontWeight: 700 }}>{s.status.toUpperCase()}</span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
