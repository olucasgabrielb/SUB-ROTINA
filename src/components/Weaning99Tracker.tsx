'use client';

import { useTransition } from 'react';
import type { EntradaTesouraria, GlobalConfig } from '@/lib/types';
import { complete99PayWeaning } from '@/lib/actions';

export default function Weaning99Tracker({
  entradas,
  cfg,
}: {
  entradas: EntradaTesouraria[];
  cfg: GlobalConfig;
}) {
  const [, start] = useTransition();
  const buckets = new Map<string, number>();
  for (const e of entradas) {
    const w = isoWeekId(e.expectedRoutingDate);
    if (e.passedThrough99Pay) buckets.set(w, (buckets.get(w) ?? 0) + e.amount);
  }
  const keys = Array.from(buckets.keys()).sort();
  const max = Math.max(1, ...buckets.values());
  const active = cfg.activeProtocols.includes('99pay_weaning');

  return (
    <div className="panel">
      <h2>PROTOCOLO · DESMAME 99PAY</h2>
      <h3>Curva de dependência (semanal)</h3>
      <div className="line-chart">
        {keys.length === 0 && (
          <div className="muted tiny">Sem volume 99Pay registrado — comece já assim.</div>
        )}
        {keys.map((k) => {
          const v = buckets.get(k) ?? 0;
          const h = Math.max(4, (v / max) * 80);
          return (
            <div key={k} title={`${k}: R$ ${v.toFixed(2)}`}>
              <div className="bar-week" style={{ height: h, width: 14, background: 'var(--red)' }} />
              <div className="tiny muted" style={{ marginTop: 4 }}>{k.slice(-3)}</div>
            </div>
          );
        })}
      </div>
      <div className="tiny muted" style={{ marginTop: 8 }}>
        Linha-alvo: zero. {active ? 'Protocolo ativo.' : 'Protocolo concluído ✓'}
      </div>
      {active && (
        <button
          className="btn"
          style={{ marginTop: 8 }}
          onClick={() => start(() => { complete99PayWeaning(); })}
        >
          Marcar desmame como concluído
        </button>
      )}
    </div>
  );
}

function isoWeekId(dateISO: string): string {
  const d = new Date(dateISO + 'T00:00:00Z');
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
