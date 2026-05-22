import type { GlobalConfig } from '@/lib/types';

export default function ModeIndicator({ cfg }: { cfg: GlobalConfig }) {
  const recovery = cfg.isRecoveryMode;
  return (
    <div className={`mode-banner ${recovery ? 'recovery' : 'asset'}`}>
      <div>
        {recovery ? '⚠ MODO RECUPERAÇÃO JUDICIAL PESSOAL' : '★ MODO GESTÃO DE ATIVOS'}
        <div>
          <small>
            Teto diário: R$ {cfg.dailySpendCeiling.toFixed(2)} ·{' '}
            Protocolos ativos: {cfg.activeProtocols.length > 0 ? cfg.activeProtocols.join(', ') : '—'}
          </small>
        </div>
      </div>
      <div className="tiny muted">
        {recovery ? 'A flag vira false quando os dados provarem que você venceu.' : 'Capitalização ativa.'}
      </div>
    </div>
  );
}
