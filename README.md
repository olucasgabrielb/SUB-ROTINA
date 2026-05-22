# SUB-ROTINA

> Máquina de estados que governa a transição de um regime de sobrevivência
> (`isRecoveryMode = true`) para um regime de capitalização (`isRecoveryMode = false`).
> Stack: Next.js (App Router) + React + TypeScript. Persistência: Firestore mockado em
> JSON local (`data/store.json`) — pronto para ser trocado pelo Firebase Admin SDK
> sem mudar a interface das Server Actions.

## Como rodar

```bash
npm install
npm run dev   # http://localhost:3000
```

Na primeira execução o arquivo `data/store.json` é semeado com:
- `config/global`: `isRecoveryMode: true`, teto R$ 30, protocolos `99pay_weaning` e `nubank_attack`.
- Passivo crítico Nubank em R$ 7.762,80 com 2 parcelas de R$ 1.150,00.
- Meta acorrentada "Viagem ao Nepal" (R$ 18.000,00, bloqueada até a formatura da RJP).
- Daily log do dia corrente com 3 tarefas semente (UFRA, C20A, Resumify).

Para resetar o estado: `rm data/store.json` e recarregue a página.

## Arquitetura

Espelha o documento `sistemasubrotinaarquitetura.md` na íntegra.

### Coleções (Firestore-like)
- `users/{uid}/config/global` — verdade global. `isRecoveryMode`, `dailySpendCeiling`, `activeProtocols`, `modeChangeHistory`.
- `users/{uid}/daily_logs/{YYYY-MM-DD}` — ID é a data. Snapshot do regime no campo `isRecoveryMode`.
- `users/{uid}/passivos_e_metas/{id}` — dualidade `DEBT | GOAL`, com `visibleInMode` para a meta acorrentada.
- `users/{uid}/roteador_tesouraria/{id}` — entradas externas com decreto `NUBANK_100`.
- `users/{uid}/weekly_buffers/{YYYY-Www}` — agregado materializado por semana (colateral da regra de desconto).

### Server Actions (`src/lib/actions.ts`)
- `closeDailyLog(date, { survivalExpense, dailyGain, justification? })`
  - Lê o teto vigente do `config/global` (não hardcoded).
  - Determina farol: GREEN / YELLOW (≥80% do teto) / RED (`> teto`).
  - RED exige justificativa ≥ 10 caracteres.
  - Aplica penalidade no buffer semanal: `overflow × 2` em recovery, `overflow × 1` em asset mode.
  - Transação atômica: log + buffer movem juntos ou não se movem.
- `registerExternalIncome({ source, amount, receivedAt, linkedPaymentId, passedThrough99Pay? })`
  - Em recovery, exige recibo Nubank pago **no mesmo dia** do recebimento (decreto NUBANK_100).
  - Sem recibo válido → `ROUTING_VIOLATION` + mensagem acusatória.
- `evaluateRecoveryGraduation()` — juiz derivável. Retorna `eligible` apenas se:
  1. passivo primário zerado;
  2. `99pay_weaning` fora de `activeProtocols`;
  3. 4 semanas consecutivas de `netBuffer > 0`.
- `declareGraduation()` — só permite virar a chave se a função acima retornar `eligible: true`.

### Componentes
```
<DashboardShell>
├── <ModeIndicator />            // banner do regime
├── ProductivityColumn (Thread 1)
│   ├── <UFRAAcademicModule />
│   ├── <C20AKanbanBoard />
│   └── <ResumifyClientFunnel />
└── FinanceColumn (Thread 2)
    ├── <DailyCashValidator />   // farol + fechamento do dia
    ├── <Weaning99Tracker />     // curva de descida 99Pay
    ├── <DebtAttackProgress />   // metamorfoseia em <AssetGrowthTracker /> em asset mode
    ├── <TreasuryRouterPanel />  // entradas + decreto
    ├── <WeeklyBufferCard />
    └── <GraduationCard />
```

## Migrando para Firebase real

O único arquivo que precisa mudar é `src/lib/store.ts`. Substituir as funções
`runTransaction`/`getUser`/`read` por chamadas equivalentes ao Firebase Admin SDK
(`adminDb.runTransaction`, `adminDb.doc(...).get()`, etc.). A interface das
Server Actions foi desenhada para fazer essa troca sem mudanças nos componentes.

Depois espelhar as regras nas Firestore Security Rules como segunda muralha.

## Decisões em aberto

Permanecem do documento (§4):
1. Autoridade sobre `isRecoveryMode` — declaração manual ou derivação automática? (Atual: `declareGraduation()` exige `eligible: true`, e ainda assim é manual.)
2. Resumify como `EntradaTesouraria` ou renda discricionária?
3. Multiplicador de penalidade — atualmente 2× em recovery, 1× em asset mode.
