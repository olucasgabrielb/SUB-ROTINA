'use client';

import { useState, useTransition } from 'react';
import { registerExternalIncome } from '@/lib/actions';
import type { EntradaTesouraria, GlobalConfig, IncomeSource, Installment } from '@/lib/types';

export default function TreasuryRouterPanel({
  entradas,
  installments,
  cfg,
  todayISO,
}: {
  entradas: EntradaTesouraria[];
  installments: Installment[];
  cfg: GlobalConfig;
  todayISO: string;
}) {
  const [source, setSource] = useState<IncomeSource>('PAI');
  const [amount, setAmount] = useState<number>(1150);
  const [date, setDate] = useState<string>(todayISO);
  const [paymentId, setPaymentId] = useState<string>('');
  const [via99, setVia99] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    setError(null);
    setSuccess(null);
    start(async () => {
      const res = await registerExternalIncome({
        source,
        amount,
        receivedAt: new Date(date + 'T12:00:00').toISOString(),
        linkedPaymentId: paymentId || null,
        passedThrough99Pay: via99,
      });
      if (!res.ok) {
        setError(res.message);
      } else {
        setSuccess(`Entrada roteada (${res.entradaId}).`);
        setPaymentId('');
      }
    });
  }

  const pending_ = entradas.filter((e) => e.routingStatus === 'PENDING');
  const violated = entradas.filter((e) => e.routingStatus === 'VIOLATED');
  const routed = entradas.filter((e) => e.routingStatus === 'ROUTED');

  return (
    <div className="panel">
      <h2>ROTEADOR DE TESOURARIA</h2>
      <h3>Entradas externas · decreto {cfg.isRecoveryMode ? 'NUBANK_100' : 'DISCRETIONARY'}</h3>

      <div className="stack">
        <div className="row wrap">
          <select className="select" value={source} onChange={(e) => setSource(e.target.value as IncomeSource)} style={{ maxWidth: 200 }}>
            <option value="BOLSA_FAMILIA">Bolsa Família</option>
            <option value="PAI">Pai</option>
            <option value="DAVI">Davi</option>
            <option value="OUTRO">Outro</option>
          </select>
          <input
            className="input"
            type="number"
            min={0}
            step={0.01}
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
            style={{ maxWidth: 160 }}
          />
          <input
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ maxWidth: 180 }}
          />
        </div>

        <div className="row wrap">
          <select
            className="select"
            value={paymentId}
            onChange={(e) => setPaymentId(e.target.value)}
            style={{ maxWidth: 300 }}
          >
            <option value="">— Sem recibo Nubank vinculado —</option>
            {installments.map((i) => (
              <option key={i.installmentId} value={i.installmentId}>
                {i.installmentId} · R$ {i.amount} {i.paid ? '· PAGA' : '· em aberto'}
              </option>
            ))}
          </select>
          <label className="row tiny muted">
            <input type="checkbox" checked={via99} onChange={(e) => setVia99(e.target.checked)} />
            passou pela 99Pay
          </label>
          <button className="btn primary" onClick={submit} disabled={pending}>
            Registrar entrada
          </button>
        </div>

        {error && <div className="alert"><strong>Violação:</strong> {error}</div>}
        {success && <div className="ok">{success}</div>}
      </div>

      <div className="section-title">Pendentes / violadas</div>
      <ul className="clean">
        {[...violated, ...pending_].length === 0 && (
          <li className="muted tiny">Nada pendente. O decreto está cumprido.</li>
        )}
        {[...violated, ...pending_].map((e) => (
          <li key={e.id} className="spread">
            <div>
              <strong style={{ color: 'var(--critical)' }}>R$ {e.amount.toFixed(2)}</strong> · {e.source}
              <div className="tiny muted">recebida em {e.receivedAt.slice(0, 10)}</div>
            </div>
            <span className="tag CRITICAL">{e.routingStatus}</span>
          </li>
        ))}
      </ul>

      <div className="section-title">Roteadas (últimas)</div>
      <ul className="clean">
        {routed.length === 0 && <li className="muted tiny">Ainda sem entradas roteadas.</li>}
        {routed.slice(0, 6).map((e) => (
          <li key={e.id} className="spread">
            <div>
              R$ {e.amount.toFixed(2)} · {e.source}
              <div className="tiny muted">
                roteada em {e.routedAt?.slice(0, 10)} · recibo {e.linkedPaymentId ?? '—'}
              </div>
            </div>
            <span className="tag" style={{ color: 'var(--green)', borderColor: '#1f5a3a' }}>ROUTED</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
