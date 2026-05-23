'use client';

import { useStore } from '@/lib/useStore';
import { isoWeekId, todayId } from '@/lib/clientStore';
import AppBar from '@/components/AppBar';
import ModeIndicator from '@/components/ModeIndicator';
import ProductivityColumn from '@/components/ProductivityColumn';
import DailyCashValidator from '@/components/DailyCashValidator';
import Weaning99Tracker from '@/components/Weaning99Tracker';
import DebtAttackProgress from '@/components/DebtAttackProgress';
import TreasuryRouterPanel from '@/components/TreasuryRouterPanel';
import WeeklyBufferCard from '@/components/WeeklyBufferCard';
import GraduationCard from '@/components/GraduationCard';
import type { PassivoMeta } from '@/lib/types';

export default function SistemaPage() {
  const user = useStore();
  if (!user) return <><AppBar title="SISTEMA" /><div className="muted-2 tiny">Carregando…</div></>;

  const today = todayId();
  const log = user.daily_logs[today];
  const cfg = user.config.global;
  const passivos = Object.values(user.passivos_e_metas);
  const entradas = Object.values(user.roteador_tesouraria).sort(
    (a, b) => (a.receivedAt < b.receivedAt ? 1 : -1)
  );
  const buffer = user.weekly_buffers[isoWeekId(today)] ?? null;
  const monthly = monthlyRoutedAvg(entradas);
  const primaryDebt = passivos.find((p) => p.isPrimaryDebtTarget);
  const installments = primaryDebt?.installments ?? [];

  return (
    <>
      <AppBar title="MÁQUINA DE ESTADOS" />
      <p className="muted tiny" style={{ margin: '0 0 12px' }}>
        Módulo de disciplina: regime de recuperação ↔ gestão de ativos.
      </p>

      <ModeIndicator cfg={cfg} />

      {log && <DailyCashValidator log={log} cfg={cfg} />}
      <DebtAttackProgress passivos={passivos} cfg={cfg} monthlyRoutedAvg={monthly} />
      <Weaning99Tracker entradas={entradas} cfg={cfg} />
      <NepalLockedCard visible={cfg.isRecoveryMode} goal={passivos.find((p) => p.type === 'GOAL')} />
      {log && <ProductivityColumn log={log} />}
      <TreasuryRouterPanel
        entradas={entradas}
        installments={installments}
        cfg={cfg}
        todayISO={today}
      />
      <WeeklyBufferCard buffer={buffer} />
      <GraduationCard />
    </>
  );
}

function NepalLockedCard({ visible, goal }: { visible: boolean; goal: PassivoMeta | undefined }) {
  if (!goal) return null;
  return (
    <div className={`card ${visible ? '' : ''}`} style={{ opacity: visible ? 0.7 : 1 }}>
      <div className="label">META · {goal.label.toUpperCase()}</div>
      <div className="display small" style={{ marginTop: 4 }}>
        R$ {goal.currentBalance.toFixed(2)} / R$ {goal.targetAmount.toFixed(2)}
      </div>
      {visible && (
        <span className="chip" style={{ marginTop: 6 }}>🔒 desbloqueia ao concluir a RJP</span>
      )}
      <div className="bar" style={{ marginTop: 8 }}>
        <span
          style={{
            width: `${Math.min(100, (goal.currentBalance / Math.max(goal.targetAmount, 1)) * 100)}%`,
            background: 'var(--primary)',
          }}
        />
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>
        O sonho é o combustível da disciplina. Existe no banco, acorrentado enquanto o passivo respira.
      </p>
    </div>
  );
}

function monthlyRoutedAvg(entradas: Array<{ routedAmount: number | null; routedAt: string | null }>) {
  const byMonth = new Map<string, number>();
  for (const e of entradas) {
    if (e.routedAt && e.routedAmount) {
      const key = e.routedAt.slice(0, 7);
      byMonth.set(key, (byMonth.get(key) ?? 0) + e.routedAmount);
    }
  }
  if (byMonth.size === 0) return 0;
  const total = Array.from(byMonth.values()).reduce((a, b) => a + b, 0);
  return total / byMonth.size;
}
