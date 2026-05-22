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
