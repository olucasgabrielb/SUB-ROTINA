'use client';

import { useState, useTransition } from 'react';
import { closeDailyLog } from '@/lib/actions';
import type { DailyLog, GlobalConfig } from '@/lib/types';

export default function DailyCashValidator({
  log,
  cfg,
}: {
  log: DailyLog;
  cfg: GlobalConfig;
}) {
  const ceiling = cfg.dailySpendCeiling;
  const [expense, setExpense] = useState<number>(log.survivalExpense);
  const [gain, setGain] = useState<number>(log.dailyGain);
  const [justification, setJustification] = useState<string>(log.justification ?? '');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const overCeiling = expense > ceiling;
  const tight = expense >= ceiling * 0.8 && !overCeiling;
  const status = log.closedAt
    ? log.status
    : overCeiling
    ? 'RED'
    : tight
    ? 'YELLOW'
    : 'GREEN';

  const pct = Math.min(100, (expense / Math.max(ceiling, 1)) * 100);
  const barColor =
    status === 'RED' ? 'var(--red)' : status === 'YELLOW' ? 'var(--yellow)' : 'var(--green)';

  function submit() {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await closeDailyLog(log.date, {
        survivalExpense: expense,
        dailyGain: gain,
        justification: justification.trim() ? justification : undefined,
      });
      if (!res.ok) {
        if (res.error === 'JUSTIFICATION_REQUIRED') {
          setError('Justificativa obrigatória (≥10 caracteres) para fechar dia RED.');
        } else if (res.error === 'ALREADY_CLOSED') {
          setError('Esse dia já foi fechado.');
        } else {
          setError('Log não encontrado.');
        }
        return;
      }
      setSuccess(
        `Dia fechado: ${res.status}` +
          (res.bufferPenalty > 0
            ? ` — penalidade aplicada: R$ ${res.bufferPenalty.toFixed(2)}`
            : '')
      );
    });
  }

  return (
    <div className="panel">
      <h2>FAROL DO DIA</h2>
      <h3>
        <span className={`dot ${status}`} /> &nbsp;{log.date} · {status}
      </h3>

      <div className="kpi">
        <div className="box">
          <div className="l">Teto vigente</div>
          <div className="v">R$ {ceiling.toFixed(2)}</div>
        </div>
        <div className="box">
          <div className="l">Ganho do dia</div>
          <div className="v">R$ {gain.toFixed(2)}</div>
        </div>
        <div className="box">
          <div className="l">Caixa gerado</div>
          <div className="v">R$ {(gain - expense).toFixed(2)}</div>
        </div>
      </div>

      <div className="stack">
        <div>
          <div className="tiny muted">Gasto de sobrevivência (R$)</div>
          <input
            className="input"
            type="number"
            step="0.01"
            min={0}
            disabled={!!log.closedAt}
            value={Number.isFinite(expense) ? expense : 0}
            onChange={(e) => setExpense(parseFloat(e.target.value) || 0)}
          />
          <div className="bar" style={{ marginTop: 6 }}>
            <span style={{ width: `${pct}%`, background: barColor }} />
          </div>
          <div className="tiny muted" style={{ marginTop: 4 }}>
            {pct.toFixed(0)}% do teto · {overCeiling ? 'Estourou' : tight ? 'Margem apertada' : 'Dentro'}
          </div>
        </div>

        <div>
          <div className="tiny muted">Ganho do dia (diária ≈ 90)</div>
          <input
            className="input"
            type="number"
            step="0.01"
            min={0}
            disabled={!!log.closedAt}
            value={Number.isFinite(gain) ? gain : 0}
            onChange={(e) => setGain(parseFloat(e.target.value) || 0)}
          />
        </div>

        {(status === 'RED' || (log.closedAt && log.status === 'RED')) && (
          <div>
            <div className="tiny muted">
              Justificativa obrigatória (RED) — mín. 10 caracteres
            </div>
            <textarea
              disabled={!!log.closedAt}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Por que o teto foi estourado hoje?"
            />
          </div>
        )}

        {!log.closedAt && (
          <button className="btn primary" onClick={submit} disabled={pending}>
            {pending ? 'Fechando…' : 'Fechar o dia'}
          </button>
        )}

        {log.closedAt && (
          <div className={`farol ${log.status}`}>
            <div className="spread">
              <strong>Dia fechado em {new Date(log.closedAt).toLocaleString('pt-BR')}</strong>
              <span className={`dot ${log.status}`} />
            </div>
            {log.bufferPenalty > 0 && (
              <div className="tiny">
                Penalidade descontada do buffer semanal: R$ {log.bufferPenalty.toFixed(2)}
              </div>
            )}
            {log.justification && (
              <div className="tiny muted">Justificativa: "{log.justification}"</div>
            )}
          </div>
        )}

        {error && <div className="alert">{error}</div>}
        {success && <div className="ok">{success}</div>}
      </div>
    </div>
  );
}
