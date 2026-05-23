export type Timestamp = string;

export type DailyStatus = 'OPEN' | 'GREEN' | 'YELLOW' | 'RED';
export type Mode = 'RECOVERY' | 'ASSET';

export interface GlobalConfig {
  isRecoveryMode: boolean;
  dailySpendCeiling: number;
  modeChangedAt: Timestamp | null;
  modeChangeHistory: Array<{
    at: Timestamp;
    from: boolean;
    to: boolean;
    reason: string;
  }>;
  activeProtocols: string[];
  startingCashBalance: number;
}

export interface TaskItem {
  id: string;
  title: string;
  context: 'UFRA' | 'C20A' | 'RESUMIFY' | 'PESSOAL';
  done: boolean;
  completedAt: Timestamp | null;
}

export interface WorkCheckIn {
  checkedIn: boolean;
  shiftStart: Timestamp | null;
  shiftEnd: Timestamp | null;
  expectedGain: number;
}

export interface DailyLog {
  date: string;
  dateTimestamp: Timestamp;
  weekId: string;
  isRecoveryMode: boolean;
  closedAt: Timestamp | null;

  tasks: TaskItem[];
  studyHours: number;
  workCheckIn: WorkCheckIn | null;

  dailyGain: number;
  survivalExpense: number;
  generatedCash: number;

  status: DailyStatus;
  ceilingApplied: number;
  justification: string | null;
  bufferPenalty: number;
}

export interface Installment {
  installmentId: string;
  amount: number;
  dueDate: Timestamp;
  paid: boolean;
  paidAt: Timestamp | null;
}

export interface PassivoMeta {
  id: string;
  type: 'DEBT' | 'GOAL';
  label: string;
  priority: 'CRITICAL' | 'HIGH' | 'NORMAL';

  currentBalance: number;
  targetAmount: number;
  initialAmount: number;

  installments: Installment[] | null;
  extinctionDate: Timestamp | null;

  isPrimaryDebtTarget: boolean;
  acceptsRoutedFunds: boolean;

  visibleInMode: 'RECOVERY' | 'ASSET' | 'BOTH';

  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type IncomeSource = 'BOLSA_FAMILIA' | 'PAI' | 'DAVI' | 'OUTRO';

export interface EntradaTesouraria {
  id: string;
  source: IncomeSource;
  amount: number;
  receivedAt: Timestamp;
  expectedRoutingDate: string;

  routingDecree: 'NUBANK_100' | 'DISCRETIONARY';
  routingStatus: 'PENDING' | 'ROUTED' | 'VIOLATED';

  linkedPaymentId: string | null;
  routedAt: Timestamp | null;
  routedAmount: number | null;

  passedThrough99Pay: boolean;
  notes: string | null;
}

export interface WeeklyBuffer {
  weekId: string;
  startDate: string;
  endDate: string;
  accumulatedFreeCash: number;
  penaltiesApplied: number;
  netBuffer: number;
  daysGreen: number;
  daysYellow: number;
  daysRed: number;
}

// ============ Calendário & Fluxo (novo) =============

export type EventKind =
  | 'EVENT'
  | 'TASK'
  | 'INCOME'
  | 'EXPENSE'
  | 'PLANNING'
  | 'INVESTMENT'
  | 'GOAL';

export interface Reminder {
  minutesBefore: number;
}

export type RecurrenceFreq = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface Recurrence {
  freq: RecurrenceFreq;
  interval: number;
  byWeekday?: number[];
  until?: string;
  count?: number;
}

export interface Calendar {
  id: string;
  name: string;
  color: string;
  kind: 'GENERAL' | 'FINANCE';
  visible: boolean;
  createdAt: Timestamp;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  title: string;
  kind: EventKind;
  startsAt: Timestamp;
  endsAt: Timestamp | null;
  allDay: boolean;
  location: string | null;
  notes: string | null;
  amount: number | null;
  recurrence: Recurrence;
  reminders: Reminder[];
  done: boolean;
  doneAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface EventOccurrence {
  event: CalendarEvent;
  startsAt: Timestamp;
  endsAt: Timestamp | null;
  occurrenceId: string;
}

export interface CashFlowDay {
  date: string;
  inflow: number;
  outflow: number;
  net: number;
  balanceAfter: number;
  events: EventOccurrence[];
}

export interface Insight {
  id: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  body: string;
  date?: string;
  amount?: number;
}
