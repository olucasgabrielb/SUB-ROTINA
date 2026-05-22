import type {
  DailyLog,
  DailyStatus,
  EntradaTesouraria,
  GlobalConfig,
  IncomeSource,
  PassivoMeta,
  TaskItem,
  WeeklyBuffer,
} from './types';

export interface UserScope {
  config: { global: GlobalConfig };
  daily_logs: Record<string, DailyLog>;
  passivos_e_metas: Record<string, PassivoMeta>;
  roteador_tesouraria: Record<string, EntradaTesouraria>;
  weekly_buffers: Record<string, WeeklyBuffer>;
}

const STORAGE_KEY = 'sub-rotina:v1';

function nowISO() {
  return new Date().toISOString();
}

export function todayId() {
  return new Date().toISOString().slice(0, 10);
}

export function isoWeekId(dateISO: string): string {
  const d = new Date(dateISO + 'T00:00:00Z');
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function weekBounds(weekId: string): { start: string; end: string } {
  const [yStr, wStr] = weekId.split('-W');
  const year = Number(yStr);
  const week = Number(wStr);
  const simple = new Date(Date.UTC(year, 0, 1 + (week - 1) * 7));
  const dow = simple.getUTCDay();
  if (dow <= 4) simple.setUTCDate(simple.getUTCDate() - simple.getUTCDay() + 1);
  else simple.setUTCDate(simple.getUTCDate() + 8 - simple.getUTCDay());
  const start = simple.toISOString().slice(0, 10);
  const end = new Date(simple.getTime() + 6 * 86400000).toISOString().slice(0, 10);
  return { start, end };
}

function seedUser(): UserScope {
  const t = nowISO();
  const today = todayId();
  return {
    config: {
      global: {
        isRecoveryMode: true,
        dailySpendCeiling: 30,
        modeChangedAt: null,
        modeChangeHistory: [],
        activeProtocols: ['99pay_weaning', 'nubank_attack'],
      },
    },
    daily_logs: {
      [today]: {
        date: today,
        dateTimestamp: t,
        weekId: isoWeekId(today),
        isRecoveryMode: true,
        closedAt: null,
        tasks: [
          { id: 't1', title: 'Estudar Fisiologia Vegetal — capítulo 4', context: 'UFRA', done: false, completedAt: null },
          { id: 't2', title: 'C20A: fix layout do header', context: 'C20A', done: false, completedAt: null },
          { id: 't3', title: 'Resumify: responder lead "Marina"', context: 'RESUMIFY', done: false, completedAt: null },
        ],
        studyHours: 0,
        workCheckIn: { checkedIn: false, shiftStart: null, shiftEnd: null, expectedGain: 90 },
        dailyGain: 0,
        survivalExpense: 0,
        generatedCash: 0,
        status: 'OPEN',
        ceilingApplied: 30,
        justification: null,
        bufferPenalty: 0,
      },
    },
    passivos_e_metas: {
      nubank: {
        id: 'nubank',
        type: 'DEBT',
        label: 'Nubank — Passivo Crítico',
        priority: 'CRITICAL',
        currentBalance: 7762.8,
        targetAmount: 0,
        initialAmount: 7762.8,
        installments: [
          { installmentId: 'parc-001', amount: 1150, dueDate: today, paid: false, paidAt: null },
          { installmentId: 'parc-002', amount: 1150, dueDate: today, paid: false, paidAt: null },
        ],
        extinctionDate: null,
        isPrimaryDebtTarget: true,
        acceptsRoutedFunds: true,
        visibleInMode: 'BOTH',
        createdAt: t,
        updatedAt: t,
      },
      nepal: {
        id: 'nepal',
        type: 'GOAL',
        label: 'Viagem ao Nepal',
        priority: 'NORMAL',
        currentBalance: 0,
        targetAmount: 18000,
        initialAmount: 0,
        installments: null,
        extinctionDate: null,
        isPrimaryDebtTarget: false,
        acceptsRoutedFunds: false,
        visibleInMode: 'BOTH',
        createdAt: t,
        updatedAt: t,
      },
    },
    roteador_tesouraria: {},
    weekly_buffers: {},
  };
}

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

let memCache: UserScope | null = null;

export function read(): UserScope {
  if (!isBrowser()) {
    if (!memCache) memCache = seedUser();
    return memCache;
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const fresh = seedUser();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }
  try {
    return JSON.parse(raw) as UserScope;
  } catch {
    const fresh = seedUser();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }
}

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) fn();
}

export function write(mut: (s: UserScope) => void): UserScope {
  const s = read();
  mut(s);
  if (isBrowser()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } else {
    memCache = s;
  }
  notify();
  return s;
}

export function reset(): void {
  if (isBrowser()) window.localStorage.removeItem(STORAGE_KEY);
  memCache = null;
  notify();
}

export function ensureTodayLog(): void {
  write((s) => {
    const today = todayId();
    if (s.daily_logs[today]) return;
    const cfg = s.config.global;
    s.daily_logs[today] = {
      date: today,
      dateTimestamp: nowISO(),
      weekId: isoWeekId(today),
      isRecoveryMode: cfg.isRecoveryMode,
      closedAt: null,
      tasks: [],
      studyHours: 0,
      workCheckIn: { checkedIn: false, shiftStart: null, shiftEnd: null, expectedGain: 90 },
      dailyGain: 0,
      survivalExpense: 0,
      generatedCash: 0,
      status: 'OPEN',
      ceilingApplied: cfg.dailySpendCeiling,
      justification: null,
      bufferPenalty: 0,
    };
  });
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export type CloseResult =
  | { ok: true; status: DailyStatus; bufferPenalty: number }
  | { ok: false; error: 'JUSTIFICATION_REQUIRED' | 'ALREADY_CLOSED' | 'NOT_FOUND' };

export function closeDailyLog(
  date: string,
  payload: { survivalExpense: number; dailyGain: number; justification?: string }
): CloseResult {
  let out: CloseResult = { ok: false, error: 'NOT_FOUND' };
  write((s) => {
    if (!s.daily_logs[date]) return;
    const log = s.daily_logs[date];
    if (log.closedAt) {
      out = { ok: false, error: 'ALREADY_CLOSED' };
      return;
    }
    const cfg = s.config.global;
    const ceiling = cfg.dailySpendCeiling;
    const isRecoveryMode = cfg.isRecoveryMode;
    const { survivalExpense, dailyGain, justification } = payload;

    const overCeiling = survivalExpense > ceiling;
    const tightMargin = survivalExpense >= ceiling * 0.8;
    let status: DailyStatus;
    if (overCeiling) status = 'RED';
    else if (tightMargin) status = 'YELLOW';
    else status = 'GREEN';

    if (status === 'RED' && (!justification || justification.trim().length < 10)) {
      out = { ok: false, error: 'JUSTIFICATION_REQUIRED' };
      return;
    }

    let bufferPenalty = 0;
    if (status === 'RED') {
      const overflow = survivalExpense - ceiling;
      bufferPenalty = isRecoveryMode ? overflow * 2 : overflow;
    }

    const generatedCash = dailyGain - survivalExpense;
    const weekId = isoWeekId(date);

    log.survivalExpense = survivalExpense;
    log.dailyGain = dailyGain;
    log.generatedCash = generatedCash;
    log.status = status;
    log.ceilingApplied = ceiling;
    log.justification = justification ?? null;
    log.bufferPenalty = bufferPenalty;
    log.isRecoveryMode = isRecoveryMode;
    log.closedAt = nowISO();

    const bounds = weekBounds(weekId);
    const buf =
      s.weekly_buffers[weekId] ??
      ({
        weekId,
        startDate: bounds.start,
        endDate: bounds.end,
        accumulatedFreeCash: 0,
        penaltiesApplied: 0,
        netBuffer: 0,
        daysGreen: 0,
        daysYellow: 0,
        daysRed: 0,
      } as WeeklyBuffer);

    buf.accumulatedFreeCash += Math.max(generatedCash, 0);
    buf.penaltiesApplied += bufferPenalty;
    buf.netBuffer += Math.max(generatedCash, 0) - bufferPenalty;
    (buf as any)[`days${capitalize(status)}`] += 1;
    s.weekly_buffers[weekId] = buf;

    out = { ok: true, status, bufferPenalty };
  });
  return out;
}

export type RoutingResult =
  | { ok: true; entradaId: string; routingStatus: 'ROUTED' }
  | { ok: false; error: 'ROUTING_VIOLATION'; pendingAmount: number; message: string };

export function registerExternalIncome(input: {
  source: IncomeSource;
  amount: number;
  receivedAt: string;
  linkedPaymentId: string | null;
  passedThrough99Pay?: boolean;
}): RoutingResult {
  const routingDate = input.receivedAt.slice(0, 10);
  let out: RoutingResult = {
    ok: false,
    error: 'ROUTING_VIOLATION',
    pendingAmount: input.amount,
    message: '',
  };
  write((s) => {
    const cfg = s.config.global;
    const isRecoveryMode = cfg.isRecoveryMode;

    if (isRecoveryMode) {
      let paymentValid = false;
      if (input.linkedPaymentId) {
        const debt = Object.values(s.passivos_e_metas).find((p) => p.isPrimaryDebtTarget);
        if (debt) {
          const installments = debt.installments ?? [];
          const matched = installments.find((i) => i.installmentId === input.linkedPaymentId);
          if (matched?.paid && matched.paidAt) {
            paymentValid = matched.paidAt.slice(0, 10) === routingDate;
          }
        }
      }
      if (!paymentValid) {
        out = {
          ok: false,
          error: 'ROUTING_VIOLATION',
          pendingAmount: input.amount,
          message:
            `Decreto NUBANK_100 violado. Você registrou R$ ${input.amount.toFixed(2)} ` +
            `de ${input.source} em ${routingDate}, mas nenhum pagamento Nubank ` +
            `correspondente foi associado nesta data. Rotear antes de prosseguir.`,
        };
        return;
      }
    }

    const id = 'ent-' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    s.roteador_tesouraria[id] = {
      id,
      source: input.source,
      amount: input.amount,
      receivedAt: input.receivedAt,
      expectedRoutingDate: routingDate,
      routingDecree: isRecoveryMode ? 'NUBANK_100' : 'DISCRETIONARY',
      routingStatus: 'ROUTED',
      linkedPaymentId: input.linkedPaymentId,
      routedAt: nowISO(),
      routedAmount: input.amount,
      passedThrough99Pay: !!input.passedThrough99Pay,
      notes: null,
    };
    out = { ok: true, entradaId: id, routingStatus: 'ROUTED' };
  });
  return out;
}

export function payInstallment(installmentId: string): void {
  write((s) => {
    const debt = Object.values(s.passivos_e_metas).find((p) => p.isPrimaryDebtTarget);
    if (!debt) return;
    const inst = (debt.installments ?? []).find((i) => i.installmentId === installmentId);
    if (!inst || inst.paid) return;
    inst.paid = true;
    inst.paidAt = nowISO();
    debt.currentBalance = Math.max(0, debt.currentBalance - inst.amount);
    debt.updatedAt = nowISO();
  });
}

export function toggleTask(date: string, taskId: string): void {
  write((s) => {
    const log = s.daily_logs[date];
    if (!log) return;
    const t = log.tasks.find((x: TaskItem) => x.id === taskId);
    if (!t) return;
    t.done = !t.done;
    t.completedAt = t.done ? nowISO() : null;
  });
}

export function addTask(date: string, title: string, context: TaskItem['context']): void {
  write((s) => {
    const log = s.daily_logs[date];
    if (!log) return;
    log.tasks.push({
      id: 't-' + Date.now().toString(36),
      title,
      context,
      done: false,
      completedAt: null,
    });
  });
}

export function setStudyHours(date: string, hours: number): void {
  write((s) => {
    const log = s.daily_logs[date];
    if (!log) return;
    log.studyHours = Math.max(0, hours);
  });
}

export function checkInWork(date: string): void {
  write((s) => {
    const log = s.daily_logs[date];
    if (!log || !log.workCheckIn) return;
    log.workCheckIn.checkedIn = true;
    log.workCheckIn.shiftStart = nowISO();
  });
}

export function checkOutWork(date: string): void {
  write((s) => {
    const log = s.daily_logs[date];
    if (!log || !log.workCheckIn) return;
    log.workCheckIn.shiftEnd = nowISO();
    log.dailyGain = Math.max(log.dailyGain, log.workCheckIn.expectedGain);
  });
}

export function evaluateRecoveryGraduation(): { eligible: boolean; reasons: string[] } {
  const s = read();
  const reasons: string[] = [];
  const debt = Object.values(s.passivos_e_metas).find((p) => p.isPrimaryDebtTarget);
  if (!debt) reasons.push('Nenhum passivo primário cadastrado.');
  else if (debt.currentBalance > 0)
    reasons.push(`Passivo Nubank ainda em R$ ${debt.currentBalance.toFixed(2)}.`);

  const cfg = s.config.global;
  if (cfg.activeProtocols.includes('99pay_weaning'))
    reasons.push('Desmame da 99Pay ainda em andamento.');

  const buffers = Object.values(s.weekly_buffers).sort((a, b) => (a.weekId < b.weekId ? 1 : -1));
  const last4 = buffers.slice(0, 4);
  if (last4.length < 4)
    reasons.push(`Histórico semanal insuficiente (${last4.length}/4 semanas).`);
  else if (last4.some((b) => b.netBuffer <= 0))
    reasons.push('Caixa semanal ainda não estável (4 semanas positivas exigidas).');

  return { eligible: reasons.length === 0, reasons };
}

export function declareGraduation(): { ok: boolean; message: string } {
  const evalRes = evaluateRecoveryGraduation();
  if (!evalRes.eligible) return { ok: false, message: 'Ainda não elegível: ' + evalRes.reasons.join(' ') };
  write((s) => {
    const cfg = s.config.global;
    cfg.modeChangeHistory.push({
      at: nowISO(),
      from: cfg.isRecoveryMode,
      to: false,
      reason: 'RJP concluída — critérios atendidos.',
    });
    cfg.isRecoveryMode = false;
    cfg.dailySpendCeiling = 70;
    cfg.modeChangedAt = nowISO();
    cfg.activeProtocols = cfg.activeProtocols.filter((p) => p !== 'nubank_attack');
  });
  return { ok: true, message: 'Formatura registrada. Modo Gestão de Ativos ativo.' };
}

export function complete99PayWeaning(): void {
  write((s) => {
    s.config.global.activeProtocols = s.config.global.activeProtocols.filter(
      (p) => p !== '99pay_weaning'
    );
  });
}
