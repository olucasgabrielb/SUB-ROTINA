import type {
  Calendar,
  CalendarEvent,
  CashFlowDay,
  DailyLog,
  DailyStatus,
  EntradaTesouraria,
  EventKind,
  EventOccurrence,
  GlobalConfig,
  IncomeSource,
  Insight,
  PassivoMeta,
  Recurrence,
  Reminder,
  TaskItem,
  WeeklyBuffer,
} from './types';

export interface UserScope {
  config: { global: GlobalConfig };
  daily_logs: Record<string, DailyLog>;
  passivos_e_metas: Record<string, PassivoMeta>;
  roteador_tesouraria: Record<string, EntradaTesouraria>;
  weekly_buffers: Record<string, WeeklyBuffer>;
  calendars: Record<string, Calendar>;
  events: Record<string, CalendarEvent>;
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

export const DEFAULT_CALENDARS: Calendar[] = [
  { id: 'cal-trabalho',  name: 'Trabalho',  color: '#2563eb', kind: 'GENERAL', visible: true, createdAt: '' },
  { id: 'cal-faculdade', name: 'Faculdade', color: '#8b5cf6', kind: 'GENERAL', visible: true, createdAt: '' },
  { id: 'cal-familia',   name: 'Família',   color: '#ec4899', kind: 'GENERAL', visible: true, createdAt: '' },
  { id: 'cal-saude',     name: 'Saúde',     color: '#10b981', kind: 'GENERAL', visible: true, createdAt: '' },
  { id: 'cal-financas',  name: 'Finanças',  color: '#f59e0b', kind: 'FINANCE', visible: true, createdAt: '' },
  { id: 'cal-pessoal',   name: 'Pessoal',   color: '#6b7280', kind: 'GENERAL', visible: true, createdAt: '' },
];

function seedUser(): UserScope {
  const t = nowISO();
  const today = todayId();
  const calendars: Record<string, Calendar> = {};
  for (const c of DEFAULT_CALENDARS) calendars[c.id] = { ...c, createdAt: t };

  const events: Record<string, CalendarEvent> = {};
  const at = (d: string, h: number, m = 0) => {
    const x = new Date(d + 'T00:00:00');
    x.setHours(h, m, 0, 0);
    return x.toISOString();
  };
  const mkEvent = (e: Partial<CalendarEvent> & { id: string; title: string; calendarId: string; kind: EventKind; startsAt: string }) => {
    events[e.id] = {
      id: e.id,
      calendarId: e.calendarId,
      title: e.title,
      kind: e.kind,
      startsAt: e.startsAt,
      endsAt: e.endsAt ?? null,
      allDay: e.allDay ?? false,
      location: e.location ?? null,
      notes: e.notes ?? null,
      amount: e.amount ?? null,
      recurrence: e.recurrence ?? { freq: 'NONE', interval: 1 },
      reminders: e.reminders ?? [{ minutesBefore: 30 }],
      done: false,
      doneAt: null,
      createdAt: t,
      updatedAt: t,
    };
  };

  // Eventos sementes (algumas ocorrências hoje + recorrências financeiras)
  mkEvent({
    id: 'ev-seed-1', calendarId: 'cal-trabalho', title: 'Reunião de Equipe',
    kind: 'EVENT', startsAt: at(today, 9), endsAt: at(today, 10),
    location: 'Online',
  });
  mkEvent({
    id: 'ev-seed-2', calendarId: 'cal-financas', title: 'Cliente XP',
    kind: 'INCOME', startsAt: at(today, 11, 30), amount: 500,
  });
  mkEvent({
    id: 'ev-seed-3', calendarId: 'cal-pessoal', title: 'Almoço',
    kind: 'EVENT', startsAt: at(today, 13), endsAt: at(today, 14),
  });
  mkEvent({
    id: 'ev-seed-4', calendarId: 'cal-financas', title: 'Conta de Energia',
    kind: 'EXPENSE', startsAt: at(today, 15), amount: 240,
  });
  mkEvent({
    id: 'ev-seed-5', calendarId: 'cal-saude', title: 'Academia',
    kind: 'EVENT', startsAt: at(today, 18),
    recurrence: { freq: 'WEEKLY', interval: 1, byWeekday: [1, 3, 5] },
  });
  mkEvent({
    id: 'ev-seed-rent', calendarId: 'cal-financas', title: 'Aluguel',
    kind: 'EXPENSE', startsAt: at(today.slice(0, 8) + '05', 10), amount: 1500, allDay: true,
    recurrence: { freq: 'MONTHLY', interval: 1 },
  });
  mkEvent({
    id: 'ev-seed-internet', calendarId: 'cal-financas', title: 'Internet (Provedor Fibra)',
    kind: 'EXPENSE', startsAt: at(today.slice(0, 8) + '15', 10), amount: 120, allDay: true,
    recurrence: { freq: 'MONTHLY', interval: 1 },
  });
  mkEvent({
    id: 'ev-seed-salary', calendarId: 'cal-financas', title: 'Salário',
    kind: 'INCOME', startsAt: at(today.slice(0, 8) + '30', 10), amount: 3500, allDay: true,
    recurrence: { freq: 'MONTHLY', interval: 1 },
  });
  mkEvent({
    id: 'ev-seed-review', calendarId: 'cal-financas', title: 'Revisar orçamento do mês',
    kind: 'PLANNING', startsAt: at(today.slice(0, 8) + '20', 19), allDay: true,
    recurrence: { freq: 'MONTHLY', interval: 1 },
  });

  return {
    config: {
      global: {
        isRecoveryMode: true,
        dailySpendCeiling: 30,
        modeChangedAt: null,
        modeChangeHistory: [],
        activeProtocols: ['99pay_weaning', 'nubank_attack'],
        startingCashBalance: 1250,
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
    calendars,
    events,
  };
}

function ensureBackfill(s: UserScope) {
  if (!s.calendars || Object.keys(s.calendars).length === 0) {
    const t = nowISO();
    s.calendars = {};
    for (const c of DEFAULT_CALENDARS) s.calendars[c.id] = { ...c, createdAt: t };
  }
  if (!s.events) s.events = {};
  if (typeof s.config.global.startingCashBalance !== 'number') {
    s.config.global.startingCashBalance = 1250;
  }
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
    const s = JSON.parse(raw) as UserScope;
    ensureBackfill(s);
    return s;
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

// ============ Calendário & Eventos ============

export function listCalendars(): Calendar[] {
  return Object.values(read().calendars).sort((a, b) => a.name.localeCompare(b.name));
}

export function toggleCalendarVisible(id: string): void {
  write((s) => {
    const c = s.calendars[id];
    if (c) c.visible = !c.visible;
  });
}

export function setStartingBalance(value: number): void {
  write((s) => {
    s.config.global.startingCashBalance = value;
  });
}

export function createEvent(input: Partial<CalendarEvent> & { title: string; startsAt: string; calendarId: string; kind: EventKind }): string {
  const id = 'ev-' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  write((s) => {
    s.events[id] = {
      id,
      calendarId: input.calendarId,
      title: input.title,
      kind: input.kind,
      startsAt: input.startsAt,
      endsAt: input.endsAt ?? null,
      allDay: input.allDay ?? false,
      location: input.location ?? null,
      notes: input.notes ?? null,
      amount: input.amount ?? null,
      recurrence: input.recurrence ?? { freq: 'NONE', interval: 1 },
      reminders: input.reminders ?? [{ minutesBefore: 30 }],
      done: false,
      doneAt: null,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
  });
  return id;
}

export function deleteEvent(id: string): void {
  write((s) => {
    delete s.events[id];
  });
}

export function toggleEventDone(eventId: string, occurrenceISO: string): void {
  write((s) => {
    const e = s.events[eventId];
    if (!e) return;
    if (e.recurrence.freq === 'NONE') {
      e.done = !e.done;
      e.doneAt = e.done ? nowISO() : null;
    } else {
      const key = `__done__${occurrenceISO.slice(0, 10)}`;
      (e as any)[key] = !((e as any)[key] ?? false);
    }
    e.updatedAt = nowISO();
  });
}

function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  const day = r.getDate();
  r.setMonth(r.getMonth() + n);
  if (r.getDate() < day) r.setDate(0);
  return r;
}

export function expandEvents(fromISO: string, toISO: string): EventOccurrence[] {
  const s = read();
  const from = new Date(fromISO);
  const to = new Date(toISO);
  const out: EventOccurrence[] = [];

  for (const e of Object.values(s.events)) {
    const cal = s.calendars[e.calendarId];
    if (!cal || !cal.visible) continue;

    const start = new Date(e.startsAt);
    const dur = e.endsAt ? new Date(e.endsAt).getTime() - start.getTime() : 0;
    const rec = e.recurrence ?? { freq: 'NONE', interval: 1 };

    if (rec.freq === 'NONE') {
      if (start >= from && start <= to) {
        out.push({
          event: e,
          startsAt: e.startsAt,
          endsAt: e.endsAt,
          occurrenceId: e.id + '@' + start.toISOString(),
        });
      }
      continue;
    }

    const until = rec.until ? new Date(rec.until) : null;
    let cursor = new Date(start);
    let safety = 5000;
    let count = 0;

    while (cursor <= to && safety-- > 0) {
      if (rec.count && count >= rec.count) break;
      if (until && cursor > until) break;

      let include = true;
      if (rec.freq === 'WEEKLY' && rec.byWeekday && rec.byWeekday.length > 0) {
        include = rec.byWeekday.includes(cursor.getDay());
      }

      if (include && cursor >= from && cursor <= to) {
        const endsAt = dur > 0 ? new Date(cursor.getTime() + dur).toISOString() : null;
        out.push({
          event: e,
          startsAt: cursor.toISOString(),
          endsAt,
          occurrenceId: e.id + '@' + cursor.toISOString(),
        });
        count++;
      }

      switch (rec.freq) {
        case 'DAILY':
          cursor = new Date(cursor.getTime() + 86400000 * (rec.interval || 1));
          break;
        case 'WEEKLY':
          if (rec.byWeekday && rec.byWeekday.length > 0) {
            cursor = new Date(cursor.getTime() + 86400000);
          } else {
            cursor = new Date(cursor.getTime() + 86400000 * 7 * (rec.interval || 1));
          }
          break;
        case 'MONTHLY':
          cursor = addMonths(cursor, rec.interval || 1);
          break;
        case 'YEARLY':
          cursor = new Date(cursor);
          cursor.setFullYear(cursor.getFullYear() + (rec.interval || 1));
          break;
      }
    }
  }

  return out.sort((a, b) => (a.startsAt < b.startsAt ? -1 : 1));
}

export function occurrenceIsDone(occ: EventOccurrence): boolean {
  if (occ.event.recurrence.freq === 'NONE') return occ.event.done;
  const key = `__done__${occ.startsAt.slice(0, 10)}`;
  return !!((occ.event as any)[key]);
}

export function projectCashFlow(fromISO: string, toISO: string): CashFlowDay[] {
  const s = read();
  const occs = expandEvents(fromISO, toISO).filter(
    (o) => o.event.kind === 'INCOME' || o.event.kind === 'EXPENSE'
  );
  const byDay = new Map<string, EventOccurrence[]>();
  for (const o of occs) {
    const d = o.startsAt.slice(0, 10);
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d)!.push(o);
  }

  const days: CashFlowDay[] = [];
  const from = new Date(fromISO.slice(0, 10));
  const to = new Date(toISO.slice(0, 10));
  let bal = s.config.global.startingCashBalance;

  for (let d = new Date(from); d <= to; d = new Date(d.getTime() + 86400000)) {
    const iso = d.toISOString().slice(0, 10);
    const dayEvents = byDay.get(iso) ?? [];
    let inflow = 0,
      outflow = 0;
    for (const o of dayEvents) {
      const amt = o.event.amount ?? 0;
      if (o.event.kind === 'INCOME') inflow += amt;
      if (o.event.kind === 'EXPENSE') outflow += amt;
    }
    const net = inflow - outflow;
    bal += net;
    days.push({
      date: iso,
      inflow,
      outflow,
      net,
      balanceAfter: bal,
      events: dayEvents,
    });
  }
  return days;
}

export function computeInsights(): Insight[] {
  const now = new Date();
  const horizon = new Date(now.getTime() + 30 * 86400000);
  const flow = projectCashFlow(now.toISOString().slice(0, 10), horizon.toISOString().slice(0, 10));
  const out: Insight[] = [];

  const firstNeg = flow.find((d) => d.balanceAfter < 0);
  if (firstNeg) {
    out.push({
      id: 'risk-neg',
      severity: 'CRITICAL',
      title: 'Risco de caixa negativo',
      body: `Projeção indica saldo negativo no dia ${firstNeg.date.slice(8, 10)} (R$ ${firstNeg.balanceAfter.toFixed(2)}) devido ao acúmulo de contas a pagar.`,
      date: firstNeg.date,
      amount: firstNeg.balanceAfter,
    });
  }

  const weeks: { idx: number; inflow: number; outflow: number; start: string }[] = [];
  for (let w = 0; w < 4; w++) {
    const days = flow.slice(w * 7, w * 7 + 7);
    if (days.length === 0) continue;
    weeks.push({
      idx: w + 1,
      inflow: days.reduce((a, d) => a + d.inflow, 0),
      outflow: days.reduce((a, d) => a + d.outflow, 0),
      start: days[0].date,
    });
  }
  if (weeks.length > 0) {
    const max = weeks.reduce((m, w) => (w.outflow > m.outflow ? w : m));
    const totalOut = weeks.reduce((a, w) => a + w.outflow, 0);
    if (totalOut > 0 && max.outflow / totalOut > 0.4) {
      const pct = Math.round((max.outflow / totalOut) * 100);
      out.push({
        id: 'spike-' + max.idx,
        severity: 'WARNING',
        title: 'Pico de despesas previsto',
        body: `A semana ${max.idx} concentra ${pct}% das despesas do horizonte de 30 dias. Recomendamos reservar caixa antecipadamente.`,
      });
    }
  }

  const next7 = flow.slice(0, 7);
  const inflow7 = next7.reduce((a, d) => a + d.inflow, 0);
  const outflow7 = next7.reduce((a, d) => a + d.outflow, 0);
  if (inflow7 > outflow7 && inflow7 - outflow7 > 200) {
    out.push({
      id: 'surplus-7',
      severity: 'INFO',
      title: 'Folga prevista nos próximos 7 dias',
      body: `Você terá R$ ${(inflow7 - outflow7).toFixed(2)} de folga. Boa janela para investimento ou ataque adicional ao passivo.`,
      amount: inflow7 - outflow7,
    });
  }

  return out;
}

// ============ Parser de linguagem natural ============

export interface ParsedEvent {
  title: string;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  kind: EventKind;
  amount: number | null;
  recurrence: Recurrence;
}

const WEEKDAYS: Record<string, number> = {
  domingo: 0, dom: 0,
  segunda: 1, seg: 1, 'segunda-feira': 1,
  terça: 2, ter: 2, 'terça-feira': 2, terca: 2,
  quarta: 3, qua: 3, 'quarta-feira': 3,
  quinta: 4, qui: 4, 'quinta-feira': 4,
  sexta: 5, sex: 5, 'sexta-feira': 5,
  sábado: 6, sab: 6, sabado: 6,
};

const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];

function pad(n: number) { return String(n).padStart(2, '0'); }

export function parseNaturalLanguage(input: string, base = new Date()): ParsedEvent | null {
  if (!input.trim()) return null;
  let text = input.trim().toLowerCase();
  const now = new Date(base);
  let date = new Date(now);
  let hour = 9;
  let minute = 0;
  let allDay = true;
  let kind: EventKind = 'EVENT';
  let amount: number | null = null;
  let recurrence: Recurrence = { freq: 'NONE', interval: 1 };

  const amountMatch = text.match(/r\$\s*(-?\d+(?:[\.,]\d{1,2})?)/);
  if (amountMatch) {
    amount = parseFloat(amountMatch[1].replace(',', '.'));
    text = text.replace(amountMatch[0], '').trim();
  } else {
    const minusMatch = text.match(/-\s*(\d+(?:[\.,]\d{1,2})?)/);
    const plusMatch = text.match(/\+\s*(\d+(?:[\.,]\d{1,2})?)/);
    if (plusMatch) {
      amount = parseFloat(plusMatch[1].replace(',', '.'));
      kind = 'INCOME';
      text = text.replace(plusMatch[0], '').trim();
    } else if (minusMatch) {
      amount = parseFloat(minusMatch[1].replace(',', '.'));
      kind = 'EXPENSE';
      text = text.replace(minusMatch[0], '').trim();
    }
  }
  if (amount !== null && kind === 'EVENT') {
    kind = /receb|salário|entr|pix\s+recebido/.test(text) ? 'INCOME' : 'EXPENSE';
  }

  // Ordem importa: específicos antes de genéricos.
  const monthlyMatch = text.match(/todo\s+dia\s+(\d{1,2})/);
  if (monthlyMatch) {
    recurrence = { freq: 'MONTHLY', interval: 1 };
    date.setDate(Number(monthlyMatch[1]));
    text = text.replace(monthlyMatch[0], '').trim();
  }
  if (recurrence.freq === 'NONE' && /\btodo\s+dia\b/.test(text)) {
    recurrence = { freq: 'DAILY', interval: 1 };
    text = text.replace(/\btodo\s+dia\b/g, '').trim();
  }
  if (/toda\s+semana|semanal/.test(text)) {
    recurrence = { freq: 'WEEKLY', interval: 1 };
    text = text.replace(/toda\s+semana|semanal/g, '').trim();
  }
  if (/todo\s+m[eê]s|mensal/.test(text)) {
    if (recurrence.freq === 'NONE') recurrence = { freq: 'MONTHLY', interval: 1 };
    text = text.replace(/todo\s+m[eê]s|mensal/g, '').trim();
  }

  // Em pt-BR muitas palavras-chave têm acentos (ã, ê, ç), e \b em JS não casa
  // com fronteiras unicode — usamos lookaround manual em \W ou começo/fim de string.
  const wb = (w: string) => new RegExp(`(?:^|\\W)${w}(?=$|\\W)`, 'iu');
  if (wb('hoje').test(text)) {
    text = text.replace(wb('hoje'), ' ').trim();
  } else if (wb('amanhã').test(text) || wb('amanha').test(text)) {
    date.setDate(date.getDate() + 1);
    text = text.replace(wb('amanhã'), ' ').replace(wb('amanha'), ' ').trim();
  } else if (/depois\s+de\s+amanh[ãa]/.test(text)) {
    date.setDate(date.getDate() + 2);
    text = text.replace(/depois\s+de\s+amanh[ãa]/, ' ').trim();
  } else {
    for (const key of Object.keys(WEEKDAYS)) {
      const re = new RegExp(`\\b${key}\\b`);
      if (re.test(text)) {
        const target = WEEKDAYS[key];
        const cur = date.getDay();
        let delta = (target - cur + 7) % 7;
        if (delta === 0) delta = 7;
        date.setDate(date.getDate() + delta);
        text = text.replace(re, '').trim();
        break;
      }
    }
    const dmMatch = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (dmMatch) {
      const d = Number(dmMatch[1]);
      const m = Number(dmMatch[2]) - 1;
      const y = dmMatch[3] ? Number(dmMatch[3].length === 2 ? '20' + dmMatch[3] : dmMatch[3]) : date.getFullYear();
      date = new Date(y, m, d);
      text = text.replace(dmMatch[0], '').trim();
    } else {
      const dmMonthMatch = text.match(/\b(\d{1,2})\s+de\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\b/);
      if (dmMonthMatch) {
        const d = Number(dmMonthMatch[1]);
        const m = MONTHS.indexOf(dmMonthMatch[2]);
        date = new Date(date.getFullYear(), m, d);
        text = text.replace(dmMonthMatch[0], '').trim();
      }
    }
  }

  const hhmm = text.match(/\b(?:às|as)?\s*(\d{1,2})(?:[:h](\d{2}))?\s*(?:h|hs|horas)?\b/);
  if (hhmm) {
    const h = Number(hhmm[1]);
    const m = hhmm[2] ? Number(hhmm[2]) : 0;
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      hour = h;
      minute = m;
      allDay = false;
      text = text.replace(hhmm[0], '').trim();
    }
  }

  const title = text
    .replace(/(?:^|\W)(?:em|de|para|no|na|às|as|dia)(?=$|\W)/giu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '')
    .trim() || 'Sem título';

  date.setHours(hour, minute, 0, 0);
  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    startsAt: date.toISOString(),
    endsAt: null,
    allDay,
    kind,
    amount,
    recurrence,
  };
}
