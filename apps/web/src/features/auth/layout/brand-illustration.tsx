/**
 * Ilustração do painel de marca: três cartões com dados de exemplo ligados por
 * linhas de rede. É decorativa (fica fora da leitura de tela) e usa dados
 * inventados, o que o painel avisa com "Dados ilustrativos".
 */

const LIBERADOS = [0, 22, 40, 45, 36, 24, 26, 24, 16, 14, 22, 36, 42, 62, 34, 36, 28, 4];
const BLOQUEADOS = [0, 0, 10, 22, 8, 4, 8, 5, 10, 10, 6, 28, 40, 14, 8, 14, 6, 0];

function Bars() {
  return (
    <div className="flex h-[84px] items-end justify-between gap-[3px]">
      {LIBERADOS.map((liberados, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa e decorativa
        <div key={i} className="flex w-[14px] flex-col justify-end gap-[2px]">
          {(BLOQUEADOS[i] ?? 0) > 0 ? (
            <span
              className="w-full rounded-[2px] bg-danger"
              style={{ height: `${BLOQUEADOS[i]}px` }}
            />
          ) : null}
          <span
            className="w-full rounded-[2px] bg-brand"
            style={{ height: `${Math.max(liberados, 3)}px` }}
          />
        </div>
      ))}
    </div>
  );
}

function Node({ x, y }: { x: number; y: number }) {
  return (
    <>
      <circle cx={x} cy={y} r="9" fill="#3b7beb" opacity="0.25" />
      <circle cx={x} cy={y} r="5" fill="#3b7beb" />
    </>
  );
}

export function BrandIllustration() {
  return (
    <div aria-hidden className="pointer-events-none relative h-[440px] w-[760px] select-none">
      <svg aria-hidden viewBox="0 0 760 440" className="absolute inset-0 size-full" fill="none">
        <path d="M56 0V202H630M630 89V353M656 395H760" stroke="#2a4a85" strokeWidth="1.5" />
        <Node x={56} y={0} />
        <Node x={630} y={202} />
        <Node x={700} y={395} />
      </svg>

      <div className="absolute top-[75px] left-24 h-[254px] w-[460px] rounded-card bg-white p-5 shadow-[0_12px_32px_rgba(4,10,24,0.35)]">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-semibold text-ink">Acessos hoje</p>
          <span className="flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-[12px] font-medium text-success">
            <span className="size-1.5 rounded-full bg-success" />
            Ao vivo
          </span>
        </div>
        <div className="mt-3 flex gap-8">
          <div>
            <p className="text-[26px] font-medium text-ink">416</p>
            <p className="flex items-center gap-1.5 text-[12px] text-muted">
              <span className="size-2 rounded-full bg-brand" />
              liberados
            </p>
          </div>
          <div>
            <p className="text-[26px] font-medium text-ink">160</p>
            <p className="flex items-center gap-1.5 text-[12px] text-muted">
              <span className="size-2 rounded-full bg-danger" />
              bloqueados
            </p>
          </div>
        </div>
        <div className="mt-3">
          <Bars />
          <div className="mt-[15px] flex justify-between text-[11px] text-faint">
            <span>6h</span>
            <span>12h</span>
            <span>18h</span>
            <span>23h</span>
          </div>
        </div>
      </div>

      <div className="absolute top-px left-[490px] flex h-[88px] w-[229px] items-center gap-3 rounded-card bg-white px-4 shadow-[0_12px_32px_rgba(4,10,24,0.35)]">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-tint text-[14px] font-semibold text-brand">
          MS
        </span>
        <div className="min-w-0">
          <p className="text-[12px]">
            <span className="font-medium text-success">Nova matrícula</span>{' '}
            <span className="text-faint">há 1 min</span>
          </p>
          <p className="text-[15px] font-semibold text-ink">Mariana Souza</p>
          <p className="text-[12px] text-muted">Plano trimestral</p>
        </div>
      </div>

      <div className="absolute top-[353px] left-[420px] h-[83px] w-[236px] rounded-card bg-white px-5 py-4 shadow-[0_12px_32px_rgba(4,10,24,0.35)]">
        <p className="text-[12px] text-muted">Recebido hoje</p>
        <p className="mt-1 flex items-center gap-2.5 text-[24px] font-semibold text-ink">
          R$ 2.340,00
          <span className="rounded-full bg-success-bg px-2 py-0.5 text-[12px] font-medium text-success">
            +12%
          </span>
        </p>
      </div>
    </div>
  );
}
