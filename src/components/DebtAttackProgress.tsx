'use client';

import { useTransition } from 'react';
import type { GlobalConfig, PassivoMeta } from '@/lib/types';
import { payInstallment } from '@/lib/actions';

export default function DebtAttackProgress({
  passivos,
  cfg,
  monthlyRoutedAvg,
}: {
  passivos: PassivoMeta[];
  cfg: GlobalConfig;
  monthlyRoutedAvg: number;
}) {
  const recovery = cfg.isRecoveryMode;
  const target = recovery
    ? passivos.find((p) => p.isPrimaryDebtTarget)
    : passivos.find((p) => p.type === 'GOAL' && p.visibleInMode !== 'RECOVERY')
      ?? passivos.find((p) => p.type === 'GOAL');

  if (!target) {
    return (
      <div className="panel">
        <h2>{recovery ? 'ATAQUE AO PASSIVO' : 'CAPITALIZAÇÃO'}</h2>
        <h3>Nenhum alvo cadastrado.</h3>
      </div>
    );
  }

  const isDebt = target.type === 'DEBT';
  const pct = isDebt
    ? Math.max(0, Math.min(100, ((target.initialAmount - target.currentBalance) / Math.max(target.initialAmount, 1)) * 100))
    : Math.max(0, Math.min(100, (target.currentBalance / Math.max(target.targetAmount, 1)) * 100));

  const remaining = isDebt ? target.currentBalance : target.targetAmount - target.currentBalance;
  const monthsToFinish = monthlyRoutedAvg > 0 ? Math.ceil(remaining / monthlyRoutedAvg) : null;

  return (
    <div className="panel">
      <h2>{isDebt ? 'ATAQUE AO PASSIVO' : 'META · ATIVOS'}</h2>
      <h3>{target.label}</h3>

      <div className="kpi">
        <div className="box">
          <div className="l">{isDebt ? 'Saldo devedor' : 'Acumulado'}</div>
          <div className="v">R$ {target.currentBalance.toFixed(2)}</div>
        </div>
        <div className="box">
          <div className="l">{isDebt ? '% quitado' : '% da meta'}</div>
          <div className="v">{pct.toFixed(1)}%</div>
        </div>
        <div className="box">
          <div className="l">Projeção</div>
          <div className="v">
            {monthsToFinish == null ? '—' : `${monthsToFinish} mês(es)`}
          </div>
        </div>
      </div>

      <div className="bar">
        <span
          style={{
            width: `${pct}%`,
            background: isDebt ? 'var(--green)' : 'var(--accent)',
          }}
        />
      </div>
      <div className="tiny muted" style={{ marginTop: 6 }}>
        {isDebt
          ? `No ritmo atual (R$ ${monthlyRoutedAvg.toFixed(2)}/mês roteado), extinção em ${monthsToFinish ?? '—'} mês(es).`
          : `Faltam R$ ${remaining.toFixed(2)} para o Nepal.`}
      </div>

      {isDebt && target.installments && target.installments.length > 0 && (
        <>
          <div className="section-title">Parcelas / pagamentos</div>
          <InstallmentList installments={target.installments} />
        </>
      )}
    </div>
  );
}

function InstallmentList({ installments }: { installments: NonNullable<PassivoMeta['installments']> }) {
  const [pending, start] = useTransition();
  return (
    <ul className="clean">
      {installments.map((i) => (
        <li key={i.installmentId} className="spread">
          <div>
            <strong>{i.installmentId}</strong> · R$ {i.amount.toFixed(2)}
            <span className="muted tiny">  · venc. {i.dueDate.slice(0, 10)}</span>
          </div>
          {i.paid ? (
            <span className="tag">✓ paga {i.paidAt ? `em ${i.paidAt.slice(0, 10)}` : ''}</span>
          ) : (
            <button
              className="btn primary"
              disabled={pending}
              onClick={() => start(() => { payInstallment(i.installmentId); })}
            >
              Marcar como paga
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
