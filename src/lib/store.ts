import fs from 'fs';
import path from 'path';
import type {
  GlobalConfig,
  DailyLog,
  PassivoMeta,
  EntradaTesouraria,
  WeeklyBuffer,
} from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

export interface UserScope {
  config: { global: GlobalConfig };
  daily_logs: Record<string, DailyLog>;
  passivos_e_metas: Record<string, PassivoMeta>;
  roteador_tesouraria: Record<string, EntradaTesouraria>;
  weekly_buffers: Record<string, WeeklyBuffer>;
}

export interface Store {
  users: Record<string, UserScope>;
}

const DEFAULT_UID = 'olucasgabrielb';

function nowISO() {
  return new Date().toISOString();
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function emptyUser(): UserScope {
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
    daily_logs: {},
    passivos_e_metas: {},
    roteador_tesouraria: {},
    weekly_buffers: {},
  };
}

function seedUser(): UserScope {
  const u = emptyUser();
  const t = nowISO();

  u.passivos_e_metas['nubank'] = {
    id: 'nubank',
    type: 'DEBT',
    label: 'Nubank — Passivo Crítico',
    priority: 'CRITICAL',
    currentBalance: 7762.8,
    targetAmount: 0,
    initialAmount: 7762.8,
    installments: [
      {
        installmentId: 'parc-001',
        amount: 1150,
        dueDate: todayISO(),
        paid: false,
        paidAt: null,
      },
      {
        installmentId: 'parc-002',
        amount: 1150,
        dueDate: todayISO(),
        paid: false,
        paidAt: null,
      },
    ],
    extinctionDate: null,
    isPrimaryDebtTarget: true,
    acceptsRoutedFunds: true,
    visibleInMode: 'BOTH',
    createdAt: t,
    updatedAt: t,
  };

  u.passivos_e_metas['nepal'] = {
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
  };

  const today = todayISO();
  u.daily_logs[today] = {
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
  };

  return u;
}

let cache: Store | null = null;
let writeMutex: Promise<unknown> = Promise.resolve();

function load(): Store {
  if (cache) return cache;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const fresh: Store = { users: { [DEFAULT_UID]: seedUser() } };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fresh, null, 2));
    cache = fresh;
    return fresh;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  cache = JSON.parse(raw) as Store;
  if (!cache.users[DEFAULT_UID]) {
    cache.users[DEFAULT_UID] = seedUser();
    persist(cache);
  }
  return cache;
}

function persist(s: Store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(s, null, 2));
  cache = s;
}

export async function runTransaction<T>(fn: (s: Store) => Promise<T> | T): Promise<T> {
  const prev = writeMutex;
  let release: (v: unknown) => void = () => {};
  writeMutex = new Promise((res) => (release = res));
  try {
    await prev.catch(() => {});
    const s = load();
    const result = await fn(s);
    persist(s);
    return result;
  } finally {
    release(undefined);
  }
}

export function read(): Store {
  return load();
}

export function getUser(uid: string = DEFAULT_UID): UserScope {
  const s = load();
  if (!s.users[uid]) {
    s.users[uid] = seedUser();
    persist(s);
  }
  return s.users[uid];
}

export const DEFAULT_USER = DEFAULT_UID;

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
  const ISOweekStart = simple;
  if (dow <= 4) ISOweekStart.setUTCDate(simple.getUTCDate() - simple.getUTCDay() + 1);
  else ISOweekStart.setUTCDate(simple.getUTCDate() + 8 - simple.getUTCDay());
  const start = ISOweekStart.toISOString().slice(0, 10);
  const end = new Date(ISOweekStart.getTime() + 6 * 86400000).toISOString().slice(0, 10);
  return { start, end };
}

export function todayId(): string {
  return new Date().toISOString().slice(0, 10);
}

export function increment(obj: Record<string, any>, key: string, delta: number) {
  obj[key] = (Number(obj[key]) || 0) + delta;
}
