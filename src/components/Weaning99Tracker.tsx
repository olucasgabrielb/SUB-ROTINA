'use client';

import type { EntradaTesouraria, GlobalConfig } from '@/lib/types';
import { complete99PayWeaning, isoWeekId } from '@/lib/clientStore';

export default function Weaning99Tracker({
  entradas,
  cfg,
}: {
  entradas: EntradaTesouraria[];
  cfg: GlobalConfig;
}) {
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
        <button className="btn" style={{ marginTop: 8 }} onClick={() => complete99PayWeaning()}>
          Marcar desmame como concluído
        </button>
      )}
    </div>
  );
}
