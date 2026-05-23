# SUB-ROTINA

> Máquina de estados que governa a transição de um regime de sobrevivência
> (`isRecoveryMode = true`) para um regime de capitalização (`isRecoveryMode = false`).
>
> **App 100% offline**, estado em `localStorage` (chave `sub-rotina:v1`), empacotável
> como APK Android via Capacitor.

Stack: Next.js (App Router, exportado estático) + React + TypeScript + Capacitor 6.

## 1. Rodar localmente no PC (dev)

```bash
npm install
npm run dev    # http://localhost:3000
```

## 2. Gerar o APK Android pelo celular (sem PC)

O GitHub Actions compila o APK pra você. Direto do celular:

1. Abra o repositório no GitHub (`olucasgabrielb/sub-rotina`) pelo navegador do Android (ou no app GitHub).
2. Toque em **Actions** → **Build Android APK** → **Run workflow** → escolha o branch e confirme.
3. Aguarde uns 3 minutos. Quando o workflow terminar:
   - Vá em **Releases** (na página inicial do repositório) → tag `latest-apk` → baixe `sub-rotina-debug.apk`.
   - Ou: dentro do próprio workflow concluído, role até **Artifacts** → baixe `sub-rotina-apk` (vem zipado).
4. Abra o `.apk` no Android. Aceite "instalar de fontes desconhecidas". Pronto, ícone na tela inicial.

A cada push novo no branch, o APK é regerado automaticamente e a release `latest-apk` atualizada.

## 3. Gerar o APK Android no seu PC (alternativa)

**Pré-requisitos no seu PC:**
- Node 20+ ✅ (já tem)
- JDK 21
- [Android Studio](https://developer.android.com/studio) — instala o SDK, build-tools e platform-tools automaticamente na primeira abertura. Ou então só `cmdline-tools` + `platform-tools` + `platforms;android-34` + `build-tools;34.0.0` via `sdkmanager`.

**Variáveis de ambiente:**
```bash
export ANDROID_HOME=$HOME/Android/Sdk      # ajuste pro caminho real
export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH
```

**Build do APK debug (3 comandos):**
```bash
npm install
npm run apk        # = build estático + cap sync + gradle assembleDebug
```

O APK sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

**Instalando no celular:**
- USB com depuração ativada: `adb install android/app/build/outputs/apk/debug/app-debug.apk`
- Ou copia o `.apk` pro celular (Google Drive / cabo) e abre direto.

**APK de release (assinado):**
1. Abre o projeto no Android Studio: `npm run cap:open`
2. Build → Generate Signed Bundle / APK → gera keystore se ainda não tem.

## 3. Alternativa rápida: rodar no celular via Wi-Fi (sem APK)

Enquanto não compila:
```bash
npm run dev -- -H 0.0.0.0
# pega o IP do PC: 192.168.x.x:3000
```
No celular, abre `http://SEU_IP:3000/` no Chrome → menu → "Adicionar à tela inicial".
Vira ícone PWA, abre em fullscreen, mas só funciona com PC ligado na mesma Wi-Fi.

## Arquitetura

Espelha o documento `sistemasubrotinaarquitetura.md`. Tudo offline em `localStorage`:

```
sub-rotina:v1 → {
  config: { global: { isRecoveryMode, dailySpendCeiling, activeProtocols, ... } },
  daily_logs: { "YYYY-MM-DD": { tasks, status, dailyGain, survivalExpense, ... } },
  passivos_e_metas: { nubank, nepal, ... },
  roteador_tesouraria: { id → entrada },
  weekly_buffers: { "YYYY-Www": { accumulatedFreeCash, penaltiesApplied, ... } }
}
```

**Regras de negócio** (`src/lib/clientStore.ts`):
- `closeDailyLog` — farol G/Y/R, RED exige justificativa ≥10 chars, penalidade `overflow × 2` em recovery (`× 1` em asset).
- `registerExternalIncome` — bloqueia entrada sem recibo Nubank pago no mesmo dia (decreto NUBANK_100).
- `evaluateRecoveryGraduation` — `eligible: true` apenas com passivo zerado + 99Pay desmamada + 4 semanas de buffer positivo.
- `declareGraduation` — só vira `isRecoveryMode` se a função acima aprovar.

**Componentes** (`src/components/`): `ModeIndicator`, `DailyCashValidator`, `ProductivityColumn` (UFRA + C20A + Resumify), `DebtAttackProgress`, `Weaning99Tracker`, `TreasuryRouterPanel`, `WeeklyBufferCard`, `GraduationCard`.

## Scripts úteis

```bash
npm run dev      # dev server (web)
npm run build    # gera out/ estático
npm run icons    # regera os PNGs do app
npm run cap:sync # build + copia pro projeto Android
npm run cap:open # abre o Android Studio
npm run apk      # build completo do APK debug
```

## Resetar dados no celular

Pelo próprio app: card "FORMATURA · RJP" → botão "Resetar dados".
Ou: limpa o storage do app nas configurações do Android.

## Decisões em aberto

1. Autoridade sobre `isRecoveryMode` — atualmente manual após `evaluateRecoveryGraduation()` aprovar.
2. Resumify como `EntradaTesouraria` ou renda discricionária?
3. Multiplicador de penalidade — atualmente 2× em recovery, 1× em asset mode.
