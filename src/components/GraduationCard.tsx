'use client';

import { useState, useTransition } from 'react';
import { declareGraduation, evaluateRecoveryGraduation, ensureTodayLog } from '@/lib/actions';

export default function GraduationCard() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ eligible: boolean; reasons: string[] } | null>(null);
  const [declareMsg, setDeclareMsg] = useState<string | null>(null);

  function check() {
    setDeclareMsg(null);
    start(async () => setResult(await evaluateRecoveryGraduation()));
  }
  function declare() {
    start(async () => {
      const r = await declareGraduation();
      setDeclareMsg(r.message);
      if (r.ok) setResult({ eligible: true, reasons: [] });
    });
  }

  return (
    <div className="panel">
      <h2>FORMATURA · RJP</h2>
      <h3>Juiz da própria recuperação</h3>
      <p className="muted tiny" style={{ marginTop: 0 }}>
        Critérios derivados: passivo zerado, 99Pay desmamada, 4 semanas de buffer líquido positivo.
      </p>
      <div className="row wrap">
        <button className="btn" onClick={check} disabled={pending}>
          Avaliar elegibilidade
        </button>
        <button
          className="btn success"
          onClick={declare}
          disabled={pending || !result?.eligible}
          title={!result?.eligible ? 'Rode a avaliação primeiro' : ''}
        >
          Declarar RJP concluída
        </button>
        <button className="btn" onClick={() => start(() => { ensureTodayLog(); })} disabled={pending}>
          Garantir log de hoje
        </button>
      </div>
      {result && (
        <div className={result.eligible ? 'ok' : 'alert'} style={{ marginTop: 10 }}>
          {result.eligible ? (
            <strong>Elegível — os dados provaram que você venceu.</strong>
          ) : (
            <div>
              <strong>Ainda não elegível.</strong>
              <ul style={{ margin: '6px 0 0 18px' }}>
                {result.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {declareMsg && <div className="ok" style={{ marginTop: 8 }}>{declareMsg}</div>}
    </div>
  );
}
