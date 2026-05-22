'use server';

import { revalidatePath } from 'next/cache';
import {
  DEFAULT_USER,
  getUser,
  increment,
  isoWeekId,
  runTransaction,
  todayId,
  weekBounds,
} from './store';
import type {
  DailyStatus,
  EntradaTesouraria,
  IncomeSource,
  Installment,
  PassivoMeta,
  TaskItem,
} from './types';

function nowISO() {
  return new Date().toISOString();
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export type CloseResult =
  | { ok: true; status: DailyStatus; bufferPenalty: number }
  | { ok: false; error: 'JUSTIFICATION_REQUIRED' | 'ALREADY_CLOSED' | 'NOT_FOUND' };

export async function closeDailyLog(
  date: string,
  payload: { survivalExpense: number; dailyGain: number; justification?: string }
): Promise<CloseResult> {
  const uid = DEFAULT_USER;

  const result = await runTransaction(async (s) => {
    const user = s.users[uid];
    if (!user.daily_logs[date]) return { ok: false as const, error: 'NOT_FOUND' as const };
    const log = user.daily_logs[date];
    if (log.closedAt) return { ok: false as const, error: 'ALREADY_CLOSED' as const };

    const cfg = user.config.global;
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
      return { ok: false as const, error: 'JUSTIFICATION_REQUIRED' as const };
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
    const buf = user.weekly_buffers[weekId] ?? {
      weekId,
      startDate: bounds.start,
      endDate: bounds.end,
      accumulatedFreeCash: 0,
      penaltiesApplied: 0,
      netBuffer: 0,
      daysGreen: 0,
      daysYellow: 0,
      daysRed: 0,
    };

    increment(buf, 'accumulatedFreeCash', Math.max(generatedCash, 0));
    increment(buf, 'penaltiesApplied', bufferPenalty);
    increment(buf, 'netBuffer', Math.max(generatedCash, 0) - bufferPenalty);
    increment(buf, `days${capitalize(status)}`, 1);

    user.weekly_buffers[weekId] = buf;

    return { ok: true as const, status, bufferPenalty };
  });

  revalidatePath('/');
  return result;
}

export type RoutingResult =
  | { ok: true; entradaId: string; routingStatus: 'ROUTED' }
  | { ok: false; error: 'ROUTING_VIOLATION'; pendingAmount: number; message: string };

export async function registerExternalIncome(input: {
  source: IncomeSource;
  amount: number;
  receivedAt: string;
  linkedPaymentId: string | null;
  passedThrough99Pay?: boolean;
}): Promise<RoutingResult> {
  const uid = DEFAULT_USER;
  const routingDate = input.receivedAt.slice(0, 10);

  const result = await runTransaction(async (s) => {
    const user = s.users[uid];
    const cfg = user.config.global;
    const isRecoveryMode = cfg.isRecoveryMode;

    if (isRecoveryMode) {
      let paymentValid = false;

      if (input.linkedPaymentId) {
        const debt = Object.values(user.passivos_e_metas).find((p) => p.isPrimaryDebtTarget);
        if (debt) {
          const installments = debt.installments ?? [];
          const matched = installments.find((i) => i.installmentId === input.linkedPaymentId);
          if (matched?.paid && matched.paidAt) {
            const paidDate = matched.paidAt.slice(0, 10);
            paymentValid = paidDate === routingDate;
          }
        }
      }

      if (!paymentValid) {
        return {
          ok: false as const,
          error: 'ROUTING_VIOLATION' as const,
          pendingAmount: input.amount,
          message:
            `Decreto NUBANK_100 violado. Você registrou R$ ${input.amount.toFixed(2)} ` +
            `de ${input.source} em ${routingDate}, mas nenhum pagamento Nubank ` +
            `correspondente foi associado nesta data. Rotear antes de prosseguir.`,
        };
      }
    }

    const id = 'ent-' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    const entrada: EntradaTesouraria = {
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
    user.roteador_tesouraria[id] = entrada;
    return { ok: true as const, entradaId: id, routingStatus: 'ROUTED' as const };
  });

  revalidatePath('/');
  return result;
}

export async function payInstallment(installmentId: string): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const user = s.users[uid];
    const debt = Object.values(user.passivos_e_metas).find((p) => p.isPrimaryDebtTarget);
    if (!debt) return;
    const inst = (debt.installments ?? []).find((i) => i.installmentId === installmentId);
    if (!inst || inst.paid) return;
    inst.paid = true;
    inst.paidAt = nowISO();
    debt.currentBalance = Math.max(0, debt.currentBalance - inst.amount);
    debt.updatedAt = nowISO();
  });
  revalidatePath('/');
  return { ok: true };
}

export async function toggleTask(date: string, taskId: string): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const log = s.users[uid].daily_logs[date];
    if (!log) return;
    const t = log.tasks.find((x: TaskItem) => x.id === taskId);
    if (!t) return;
    t.done = !t.done;
    t.completedAt = t.done ? nowISO() : null;
  });
  revalidatePath('/');
  return { ok: true };
}

export async function addTask(
  date: string,
  title: string,
  context: TaskItem['context']
): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const log = s.users[uid].daily_logs[date];
    if (!log) return;
    log.tasks.push({
      id: 't-' + Date.now().toString(36),
      title,
      context,
      done: false,
      completedAt: null,
    });
  });
  revalidatePath('/');
  return { ok: true };
}

export async function setStudyHours(date: string, hours: number): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const log = s.users[uid].daily_logs[date];
    if (!log) return;
    log.studyHours = Math.max(0, hours);
  });
  revalidatePath('/');
  return { ok: true };
}

export async function checkInWork(date: string): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const log = s.users[uid].daily_logs[date];
    if (!log || !log.workCheckIn) return;
    log.workCheckIn.checkedIn = true;
    log.workCheckIn.shiftStart = nowISO();
  });
  revalidatePath('/');
  return { ok: true };
}

export async function checkOutWork(date: string): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const log = s.users[uid].daily_logs[date];
    if (!log || !log.workCheckIn) return;
    log.workCheckIn.shiftEnd = nowISO();
    log.dailyGain = Math.max(log.dailyGain, log.workCheckIn.expectedGain);
  });
  revalidatePath('/');
  return { ok: true };
}

export async function ensureTodayLog(): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const user = s.users[uid];
    const today = todayId();
    if (user.daily_logs[today]) return;
    const cfg = user.config.global;
    user.daily_logs[today] = {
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
  revalidatePath('/');
  return { ok: true };
}

export async function evaluateRecoveryGraduation(): Promise<{
  eligible: boolean;
  reasons: string[];
}> {
  const uid = DEFAULT_USER;
  const user = getUser(uid);
  const reasons: string[] = [];

  const debt = Object.values(user.passivos_e_metas).find((p) => p.isPrimaryDebtTarget);
  if (!debt) {
    reasons.push('Nenhum passivo primário cadastrado.');
  } else if (debt.currentBalance > 0) {
    reasons.push(`Passivo Nubank ainda em R$ ${debt.currentBalance.toFixed(2)}.`);
  }

  const cfg = user.config.global;
  if (cfg.activeProtocols.includes('99pay_weaning')) {
    reasons.push('Desmame da 99Pay ainda em andamento.');
  }

  const buffers = Object.values(user.weekly_buffers).sort((a, b) =>
    a.weekId < b.weekId ? 1 : -1
  );
  const last4 = buffers.slice(0, 4);
  if (last4.length < 4) {
    reasons.push(`Histórico semanal insuficiente (${last4.length}/4 semanas).`);
  } else if (last4.some((b) => b.netBuffer <= 0)) {
    reasons.push('Caixa semanal ainda não estável (4 semanas positivas exigidas).');
  }

  return { eligible: reasons.length === 0, reasons };
}

export async function declareGraduation(): Promise<{ ok: boolean; message: string }> {
  const uid = DEFAULT_USER;
  const evalRes = await evaluateRecoveryGraduation();
  if (!evalRes.eligible) {
    return {
      ok: false,
      message: 'Ainda não elegível: ' + evalRes.reasons.join(' '),
    };
  }
  await runTransaction(async (s) => {
    const cfg = s.users[uid].config.global;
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
  revalidatePath('/');
  return { ok: true, message: 'Formatura registrada. Modo Gestão de Ativos ativo.' };
}

export async function complete99PayWeaning(): Promise<{ ok: boolean }> {
  const uid = DEFAULT_USER;
  await runTransaction(async (s) => {
    const cfg = s.users[uid].config.global;
    cfg.activeProtocols = cfg.activeProtocols.filter((p) => p !== '99pay_weaning');
  });
  revalidatePath('/');
  return { ok: true };
}
