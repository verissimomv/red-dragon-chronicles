import { useState } from 'react';
import { HISTORICAL_SCROLLS } from '../game/historicalScrolls';
import { STAGE_META } from '../game/levels';
import { INSTITUTIONAL_GLOSSARY } from '../game/narrative';

interface GlossaryModalProps {
  collectedScrollIds: string[];
  onClose: () => void;
}

export function GlossaryModal({ collectedScrollIds, onClose }: GlossaryModalProps) {
  const [tab, setTab] = useState<'glossary' | 'scrolls'>('glossary');
  const collectedSet = new Set(collectedScrollIds);
  const totalCollected = collectedSet.size;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(18, 14, 28, 0.88)' }}
    >
      <div className="w-full max-w-3xl max-h-[86vh] sv-wood-box overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#6b361a] text-[#fdf2d6] border-b-[3px] border-[#421e0d] flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-[11px] font-mono-num font-bold text-[#ffd859] tracking-wider uppercase">
              Arquivos de Velho Mestre Wen · 1839–2035
            </div>
            <h2 id="glossary-modal-title" className="font-display text-base sm:text-lg font-bold text-[#fffaf0]">
              Glossário Institucional e Pergaminhos
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="sv-btn-wood px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Fechar [Esc]
          </button>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Seções do arquivo histórico"
          className="px-5 pt-3 bg-[#e8cf9b] border-b-2 border-[#b5874c] flex items-center gap-2 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'glossary'}
            onClick={() => setTab('glossary')}
            className={`px-4 py-2 text-xs sm:text-sm font-display font-bold border-t-2 border-x-2 cursor-pointer transition-colors ${
              tab === 'glossary'
                ? 'bg-[#f6e4bc] border-[#6b361a] text-[#7c1d16] -mb-[2px]'
                : 'bg-[#d6ba82] border-[#966836] text-[#593317] hover:bg-[#e5cb94]'
            }`}
          >
            Cultura Institucional (4)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'scrolls'}
            onClick={() => setTab('scrolls')}
            className={`px-4 py-2 text-xs sm:text-sm font-display font-bold border-t-2 border-x-2 cursor-pointer transition-colors ${
              tab === 'scrolls'
                ? 'bg-[#f6e4bc] border-[#6b361a] text-[#7c1d16] -mb-[2px]'
                : 'bg-[#d6ba82] border-[#966836] text-[#593317] hover:bg-[#e5cb94]'
            }`}
          >
            Pergaminhos ({totalCollected}/21)
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 bg-[#f6e4bc] text-[#3b1f10] overflow-y-auto flex-1">
          {tab === 'glossary' ? (
            <div className="grid grid-cols-1 gap-4">
              {INSTITUTIONAL_GLOSSARY.map((entry) => {
                const unlockedByScrolls = totalCollected >= entry.unlockThreshold;
                return (
                  <article
                    key={entry.id}
                    className="p-4 bg-[#fff5dc] border-2 border-[#8c481e]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-num font-bold text-[#9c3222] uppercase">
                        {entry.eraTag}
                      </span>
                      <span
                        className={`text-[11px] font-mono-num font-bold px-2 py-0.5 ${
                          unlockedByScrolls
                            ? 'bg-[#15803d] text-[#fffaf0]'
                            : 'bg-[#d6be8e] text-[#593317]'
                        }`}
                      >
                        {unlockedByScrolls
                          ? 'Arquivo Pesquisado'
                          : `Acervo Aberto · Meta: ${entry.unlockThreshold} pergaminho(s)`}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#3b1f10] mt-1">
                      {entry.title}
                    </h3>
                    <div className="text-xs font-semibold text-[#7a4f2d]">{entry.subtitle}</div>
                    <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#2d160a]">
                      {entry.summary}
                    </p>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              {STAGE_META.map((st) => {
                const scrolls = HISTORICAL_SCROLLS[st.id];
                return (
                  <section key={st.id} className="border-2 border-[#a8743c] bg-[#faeccb] p-3.5">
                    <div className="flex items-baseline justify-between gap-2 border-b-2 border-[#d4ae72] pb-2">
                      <h3 className="font-display text-sm font-bold text-[#7c1d16]">
                        Ato {st.numberLabel}: {st.title}
                      </h3>
                      <span className="text-[11px] font-mono-num font-bold text-[#6e3d1e]">
                        {st.years}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2.5">
                      {scrolls.map((sc) => {
                        const found = collectedSet.has(sc.id);
                        return (
                          <div
                            key={sc.id}
                            className={`p-3 border-2 ${
                              found
                                ? 'bg-[#fff7e2] border-[#8c481e]'
                                : 'bg-[#ebd7ab] border-[#bfa06e] text-[#7a6142]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num font-bold">
                              <span className={found ? 'text-[#9c3222]' : 'text-[#7a6142]'}>
                                Pergaminho {sc.index}/3 · {sc.year}
                              </span>
                              <span>{found ? 'Coletado' : 'Não encontrado'}</span>
                            </div>
                            <div className="text-xs sm:text-sm font-bold mt-0.5">
                              {found ? sc.title : 'Pergaminho ainda oculto nesta era'}
                            </div>
                            {found && (
                              <p className="mt-1.5 text-xs leading-relaxed text-[#3b1f10]">
                                {sc.summary}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
