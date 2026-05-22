import type { WeeklyBuffer } from '@/lib/types';

export default function WeeklyBufferCard({ buffer }: { buffer: WeeklyBuffer | null }) {
  if (!buffer) {
    return (
      <div className="panel">
        <h2>BUFFER SEMANAL</h2>
        <h3>Sem dados nesta semana.</h3>
        <p className="muted tiny">
          Feche pelo menos um dia para que o agregado materializado seja criado.
        </p>
      </div>
    );
  }
  return (
    <div className="panel">
      <h2>BUFFER SEMANAL · {buffer.weekId}</h2>
      <h3>R$ {buffer.netBuffer.toFixed(2)} líquido</h3>
      <div className="kpi">
        <div className="box">
          <div className="l">Acumulado livre</div>
          <div className="v">R$ {buffer.accumulatedFreeCash.toFixed(2)}</div>
        </div>
        <div className="box">
          <div className="l">Penalidades</div>
          <div className="v">R$ {buffer.penaltiesApplied.toFixed(2)}</div>
        </div>
        <div className="box">
          <div className="l">G / Y / R</div>
          <div className="v">{buffer.daysGreen} / {buffer.daysYellow} / {buffer.daysRed}</div>
        </div>
      </div>
      <div className="tiny muted">Janela: {buffer.startDate} → {buffer.endDate}</div>
    </div>
  );
}
