import type { CrossroadsDefinition, GovernanceChoiceId } from '../game/types';

interface CrossroadsModalProps {
  crossroads: CrossroadsDefinition;
  onSelect: (choiceId: GovernanceChoiceId) => void;
}

export function CrossroadsModal({ crossroads, onSelect }: CrossroadsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crossroads-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      style={{ backgroundColor: 'rgba(18, 14, 28, 0.90)' }}
    >
      <div className="w-full max-w-3xl sv-wood-box overflow-hidden my-auto">
        {/* Carved Wood Header */}
        <div className="px-5 py-3.5 bg-[#6b361a] text-[#fdf2d6] border-b-[3px] border-[#421e0d]">
          <div className="text-[11px] font-mono-num font-bold text-[#ffd859] tracking-wider uppercase">
            Encruzilhada Histórica · {crossroads.yearLabel}
          </div>
          <h2 id="crossroads-title" className="font-display text-lg sm:text-xl font-bold text-[#fffaf0] mt-0.5">
            {crossroads.title}
          </h2>
        </div>

        {/* Parchment Body */}
        <div className="p-5 sm:p-6 bg-[#f6e4bc] text-[#3b1f10]">
          <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-[#2d160a]">
            {crossroads.dilemma}
          </p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {crossroads.options.map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect(opt.id)}
                className="text-left p-4 bg-[#fff5dc] border-[3px] border-[#6b361a] hover:bg-[#ffe8b3] focus-visible:outline-2 focus-visible:outline-[#c83226] transition-colors flex flex-col justify-between gap-3 cursor-pointer shadow-[inset_0_0_0_2px_#e2be84]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-mono-num font-bold uppercase px-1.5 py-0.5 text-[#fffaf0]"
                      style={{ backgroundColor: opt.accentColor }}
                    >
                      Via {idx === 0 ? 'I' : 'II'}
                    </span>
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#3b1f10] mt-2 leading-snug">
                    {opt.title}
                  </h3>
                  <p className="text-xs font-medium text-[#6b3f1e] mt-1 leading-relaxed">
                    {opt.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t-2 border-[#d4ae72]">
                  <div className="text-[11px] font-bold uppercase text-[#8c231c] tracking-wide">
                    Impacto na Jornada
                  </div>
                  <p className="text-xs font-semibold text-[#2d160a] mt-1 leading-relaxed">
                    {opt.effectSummary}
                  </p>
                  <div className="mt-3 sv-btn-primary py-2 px-3 text-center text-xs font-display font-bold">
                    Escolher esta Via
                  </div>
                </div>
              </button>
            ))}
          </div>

          <p className="mt-4 text-xs text-[#7a4f2d] font-medium">
            Sua decisão molda os atributos de Lin nos próximos atos e a reflexão de Velho Mestre Wen.
          </p>
        </div>
      </div>
    </div>
  );
}
