'use client';

import { useStore } from '@/lib/useStore';
import { isoWeekId, todayId } from '@/lib/clientStore';
import ModeIndicator from '@/components/ModeIndicator';
import ProductivityColumn from '@/components/ProductivityColumn';
import DailyCashValidator from '@/components/DailyCashValidator';
import Weaning99Tracker from '@/components/Weaning99Tracker';
import DebtAttackProgress from '@/components/DebtAttackProgress';
import TreasuryRouterPanel from '@/components/TreasuryRouterPanel';
import WeeklyBufferCard from '@/components/WeeklyBufferCard';
import GraduationCard from '@/components/GraduationCard';
import type { PassivoMeta } from '@/lib/types';

export default function Dashboard() {
  const user = useStore();

  if (!user) {
    return (
      <div className="shell">
        <div className="muted tiny">Carregando estado local…</div>
      </div>
    );
  }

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
    <div className="shell">
      <header className="spread" style={{ marginBottom: 12 }}>
        <div>
          <div className="tiny muted" style={{ letterSpacing: '0.1em' }}>
            SISTEMA SUB-ROTINA
          </div>
          <h1 style={{ margin: 0, fontSize: 22 }}>
            Máquina de estados · {today}
          </h1>
        </div>
        <div className="tiny muted">
          isRecoveryMode = <strong>{String(cfg.isRecoveryMode)}</strong> · buffer-id {isoWeekId(today)}
        </div>
      </header>

      <ModeIndicator cfg={cfg} />

      <div className="grid-2">
        <div>
          {log && <DailyCashValidator log={log} cfg={cfg} />}
          <DebtAttackProgress passivos={passivos} cfg={cfg} monthlyRoutedAvg={monthly} />
          <Weaning99Tracker entradas={entradas} cfg={cfg} />
          <NepalLockedCard
            visible={cfg.isRecoveryMode}
            goal={passivos.find((p) => p.type === 'GOAL')}
          />
        </div>

        <div>
          {log && <ProductivityColumn log={log} />}
          <TreasuryRouterPanel
            entradas={entradas}
            installments={installments}
            cfg={cfg}
            todayISO={today}
          />
          <WeeklyBufferCard buffer={buffer} />
          <GraduationCard />
        </div>
      </div>

      <footer style={{ marginTop: 20 }} className="tiny muted">
        100% offline · estado em <code>localStorage</code> (chave <code>sub-rotina:v1</code>) · empacotável como APK via Capacitor.
      </footer>
    </div>
  );
}

function NepalLockedCard({ visible, goal }: { visible: boolean; goal: PassivoMeta | undefined }) {
  if (!goal) return null;
  return (
    <div className={`panel ${visible ? 'lock' : ''}`}>
      <h2>META · {goal.label.toUpperCase()}</h2>
      <h3>
        R$ {goal.currentBalance.toFixed(2)} / R$ {goal.targetAmount.toFixed(2)}{' '}
        {visible && <span className="lock-badge">🔒 desbloqueia ao concluir a RJP</span>}
      </h3>
      <div className="bar">
        <span
          style={{
            width: `${Math.min(100, (goal.currentBalance / Math.max(goal.targetAmount, 1)) * 100)}%`,
            background: 'var(--accent)',
          }}
        />
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>
        O sonho é o combustível da disciplina. Ele <em>existe</em> no banco, mas fica acorrentado enquanto o passivo respira.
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
