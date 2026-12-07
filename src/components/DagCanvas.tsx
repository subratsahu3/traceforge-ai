import React from 'react';
import type { AgentDagNodeSpec, NodeExecState } from '../engine/dagEngine';

interface DagCanvasProps {
  nodes: AgentDagNodeSpec[];
  nodeStates: Record<string, NodeExecState>;
  activeNodeId: string;
  chaosTargetNodeId: string;
  hasChaosFault: boolean;
  onSelectChaosNode: (id: string) => void;
}

const STATE_PALETTE: Record<NodeExecState, { stroke: string; fill: string; text: string; badge: string }> = {
  PENDING: { stroke: '#334155', fill: '#0b0e18', text: '#94a3b8', badge: 'WAIT' },
  RUNNING: { stroke: '#00f0ff', fill: '#061a26', text: '#e0f2fe', badge: 'RUN' },
  COMMITTED: { stroke: '#10b981', fill: '#062018', text: '#d1fae5', badge: 'OK' },
  RETRYING: { stroke: '#f59e0b', fill: '#221706', text: '#fef3c7', badge: 'RETRY' },
  ROLLED_BACK: { stroke: '#a855f7', fill: '#190b28', text: '#f3e8ff', badge: 'UNDO' },
  HITL_PAUSED: { stroke: '#eab308', fill: '#241b05', text: '#fef08a', badge: 'HITL' },
  FAILED: { stroke: '#ff2a3c', fill: '#26080d', text: '#fee2e2', badge: 'FAIL' },
};

export const DagCanvas: React.FC<DagCanvasProps> = ({
  nodes,
  nodeStates,
  activeNodeId,
  chaosTargetNodeId,
  hasChaosFault,
  onSelectChaosNode,
}) => {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  return (
    <div className="dag-wrap">
      <svg viewBox="0 0 1040 420" width="100%" className="dag-svg" role="img" aria-label="Multi-Agent DAG Topology">
        <defs>
          <marker id="arrow-dim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
          </marker>
          <marker id="arrow-hot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#00f0ff" />
          </marker>
          <filter id="node-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle Tactical Grid */}
        <g stroke="rgba(255,255,255,0.035)" strokeWidth="1">
          {[140, 280, 420, 560, 700, 840, 980].map((x) => (
            <line key={x} x1={x} y1={16} x2={x} y2={404} />
          ))}
          {[90, 210, 330].map((y) => (
            <line key={y} x1={16} y1={y} x2={1024} y2={y} />
          ))}
        </g>

        {/* Directed Topological Edges */}
        {nodes.map((dst) =>
          dst.deps.map((srcId) => {
            const src = byId[srcId];
            if (!src) return null;
            const st = nodeStates[dst.id] || 'PENDING';
            const hot = st === 'RUNNING' || st === 'COMMITTED' || st === 'RETRYING';
            const rolled = st === 'ROLLED_BACK';
            const stroke = rolled ? '#a855f7' : st === 'FAILED' ? '#ff2a3c' : hot ? '#00f0ff' : '#334155';
            const x1 = src.x + 68;
            const y1 = src.y;
            const x2 = dst.x - 74;
            const y2 = dst.y;
            const cx = (x1 + x2) / 2;
            const pathD = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
            return (
              <path
                key={`${srcId}->${dst.id}`}
                d={pathD}
                fill="none"
                stroke={stroke}
                strokeWidth={hot || rolled ? 2.4 : 1.6}
                strokeDasharray={rolled ? '5 4' : undefined}
                markerEnd={hot ? 'url(#arrow-hot)' : 'url(#arrow-dim)'}
                className={hot ? 'edge-animated' : ''}
              />
            );
          })
        )}

        {/* Clickable Agent & Gate Nodes */}
        {nodes.map((node) => {
          const st = nodeStates[node.id] || 'PENDING';
          const pal = STATE_PALETTE[st];
          const isCurrent = activeNodeId === node.id;
          const isChaos = hasChaosFault && chaosTargetNodeId === node.id;

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectChaosNode(node.id)}
            >
              {isCurrent && (
                <rect
                  x={-76}
                  y={-40}
                  width={152}
                  height={80}
                  rx={16}
                  fill="none"
                  stroke="#00f0ff"
                  strokeOpacity={0.55}
                  strokeWidth={2}
                  className="pulse-ring"
                />
              )}
              <rect
                x={-68}
                y={-32}
                width={136}
                height={64}
                rx={12}
                fill={pal.fill}
                stroke={pal.stroke}
                strokeWidth={isCurrent || isChaos ? 2.4 : 1.5}
                filter={isCurrent ? 'url(#node-glow)' : undefined}
              />
              {isChaos && (
                <g transform="translate(50, -34)">
                  <rect x={-18} y={-8} width={36} height={16} rx={8} fill="#ff2a3c" />
                  <text x={0} y={3} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#ffffff">CHAOS</text>
                </g>
              )}
              <rect x={-58} y={-23} width={44} height={14} rx={4} fill={pal.stroke} fillOpacity={0.22} />
              <text x={-36} y={-13} textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="700" fill={pal.stroke}>
                {pal.badge}
              </text>
              <text x={58} y={-13} textAnchor="end" fontSize="7.8" fontFamily="monospace" fill="#64748b">
                {node.role.toUpperCase()}
              </text>
              <text x={0} y={7} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={pal.text}>
                {node.label}
              </text>
              <text x={0} y={22} textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#94a3b8">
                {node.model}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
