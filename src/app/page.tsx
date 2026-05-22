import { getUser, isoWeekId, todayId } from '@/lib/store';
import ModeIndicator from '@/components/ModeIndicator';
import ProductivityColumn from '@/components/ProductivityColumn';
import DailyCashValidator from '@/components/DailyCashValidator';
import Weaning99Tracker from '@/components/Weaning99Tracker';
import DebtAttackProgress from '@/components/DebtAttackProgress';
import TreasuryRouterPanel from '@/components/TreasuryRouterPanel';
import WeeklyBufferCard from '@/components/WeeklyBufferCard';
import GraduationCard from '@/components/GraduationCard';
import { ensureTodayLog } from '@/lib/actions';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  await ensureTodayLog();
  const user = getUser();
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
          <DailyCashValidator log={log} cfg={cfg} />
          <DebtAttackProgress passivos={passivos} cfg={cfg} monthlyRoutedAvg={monthly} />
          <Weaning99Tracker entradas={entradas} cfg={cfg} />
          <NepalLockedCard
            visible={cfg.isRecoveryMode}
            goal={passivos.find((p) => p.type === 'GOAL')}
          />
        </div>

        <div>
          <ProductivityColumn log={log} />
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
        Stack: Next.js (App Router) + React + TypeScript · Firestore mockado em <code>data/store.json</code>.
        Para produção: trocar <code>src/lib/store.ts</code> pelo Firebase Admin SDK e replicar as regras nas Firestore Security Rules.
      </footer>
    </div>
  );
}

function NepalLockedCard({
  visible,
  goal,
}: {
  visible: boolean;
  goal: ReturnType<typeof Object.values>[number] | undefined;
}) {
  if (!goal) return null;
  const g = goal as { label: string; currentBalance: number; targetAmount: number };
  return (
    <div className={`panel ${visible ? 'lock' : ''}`}>
      <h2>META · {g.label.toUpperCase()}</h2>
      <h3>
        R$ {g.currentBalance.toFixed(2)} / R$ {g.targetAmount.toFixed(2)}{' '}
        {visible && <span className="lock-badge">🔒 desbloqueia ao concluir a RJP</span>}
      </h3>
      <div className="bar">
        <span
          style={{
            width: `${Math.min(100, (g.currentBalance / Math.max(g.targetAmount, 1)) * 100)}%`,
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
