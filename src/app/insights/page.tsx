'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/lib/useStore';
import { computeInsights, projectCashFlow, setStartingBalance, todayId } from '@/lib/clientStore';
import AppBar from '@/components/AppBar';

export default function InsightsPage() {
  const user = useStore();
  const today = todayId();
  const horizon = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
  const flow = useMemo(() => (user ? projectCashFlow(today, horizon) : []), [user, today, horizon]);
  const insights = useMemo(() => (user ? computeInsights() : []), [user]);
  const [editing, setEditing] = useState(false);
  const [draftBal, setDraftBal] = useState<string>('');

  if (!user) return <><AppBar /><div className="muted-2 tiny">Carregando…</div></>;

  const maxBal = Math.max(...flow.map((d) => d.balanceAfter), user.config.global.startingCashBalance, 1);
  const minBal = Math.min(...flow.map((d) => d.balanceAfter), 0);
  const range = Math.max(maxBal - minBal, 1);

  return (
    <>
      <AppBar />
      <h2 style={{ margin: '0 0 4px' }}>Análise de Inteligência</h2>
      <div className="muted tiny" style={{ marginBottom: 12 }}>
        Sintetizando seus dados financeiros e operacionais para otimizar sua rotina.
      </div>

      <div className="card">
        <div className="spread">
          <div>
            <div className="label">Saldo inicial</div>
            {editing ? (
              <div className="row">
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  value={draftBal}
                  onChange={(e) => setDraftBal(e.target.value)}
                  style={{ maxWidth: 140 }}
                />
                <button
                  className="btn small primary"
                  onClick={() => {
                    setStartingBalance(Number(draftBal) || 0);
                    setEditing(false);
                  }}
                >
                  Salvar
                </button>
              </div>
            ) : (
              <div className="display small">R$ {user.config.global.startingCashBalance.toFixed(2)}</div>
            )}
          </div>
          {!editing && (
            <button
              className="btn small"
              onClick={() => {
                setDraftBal(String(user.config.global.startingCashBalance));
                setEditing(true);
              }}
            >
              Editar
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ gap: 8 }}>
          <span style={{ fontSize: 22 }}>📊</span>
          <strong>Tensão Financeira</strong>
        </div>
        <div className="tiny muted" style={{ marginTop: 4 }}>
          Projeção de fluxo de caixa para os próximos 15 dias. Linha vermelha indica caixa &lt; 0.
        </div>
        <div className="line-chart-bars">
          {flow.map((d, i) => {
            const height = ((d.balanceAfter - minBal) / range) * 100;
            const cls = d.balanceAfter < 0 ? 'expense' : d.net >= 0 ? 'income' : '';
            return (
              <div
                key={i}
                className={`bar-day ${cls}`}
                style={{ height: `${Math.max(4, height)}%` }}
                title={`${d.date}: R$ ${d.balanceAfter.toFixed(2)}`}
              />
            );
          })}
        </div>
        <div className="spread tiny muted-2" style={{ marginTop: 4 }}>
          <span>Hoje</span>
          <span>Dia +7</span>
          <span>Dia +14</span>
        </div>
      </div>

      <div className="section-title">Alertas inteligentes</div>
      {insights.length === 0 && (
        <div className="muted-2 tiny" style={{ padding: 12 }}>Nenhum alerta no horizonte. Tudo sob controle.</div>
      )}
      {insights.map((ins) => {
        const cls =
          ins.severity === 'CRITICAL' ? 'alert' :
          ins.severity === 'WARNING'  ? 'alert warning' :
          'alert info';
        const icon = ins.severity === 'CRITICAL' ? '⚠' : ins.severity === 'WARNING' ? '◷' : 'ℹ';
        return (
          <div key={ins.id} className={cls}>
            <div className="row" style={{ gap: 8 }}>
              <span style={{ fontSize: 18 }}>{icon}</span>
              <div>
                <div style={{ fontWeight: 700 }}>{ins.title}</div>
                <div className="tiny">{ins.body}</div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
