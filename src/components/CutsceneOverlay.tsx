import { useEffect, useRef, useState } from 'react';
import type { CutsceneDefinition, CutsceneId, CutsceneSpeaker } from '../game/types';

interface CutsceneOverlayProps {
  cutscene: CutsceneDefinition;
  onComplete: () => void;
  onAdvanceBlip: (pitchHz: number) => void;
}

const SPEAKER_STYLES: Record<
  CutsceneSpeaker,
  { nameColor: string; frameBg: string; role: string; pitch: number }
> = {
  narrator: { nameColor: '#7c2d12', frameBg: '#e8d2a6', role: 'Crônica', pitch: 310 },
  wen: { nameColor: '#854d0e', frameBg: '#e2c591', role: 'Arquivista', pitch: 340 },
  lin: { nameColor: '#0e5a82', frameBg: '#c5e4f5', role: 'Jovem Cronista', pitch: 480 },
  student: { nameColor: '#991b1b', frameBg: '#f2c8c4', role: 'Movimento de 4 de Maio', pitch: 520 },
  peasant: { nameColor: '#713f12', frameBg: '#efe0b4', role: 'Aldeia de Shaanxi', pitch: 450 },
  professor: { nameColor: '#3730a3', frameBg: '#d8dcf5', role: 'Biblioteca Universitária', pitch: 420 },
  engineer: { nameColor: '#0f766e', frameBg: '#c5ebe6', role: 'Zona Especial de Shenzhen', pitch: 500 },
  doctor: { nameColor: '#166534', frameBg: '#ccebd7', role: 'Telemedicina Rural', pitch: 510 },
  boss: { nameColor: '#9f1239', frameBg: '#361626', role: 'Chefe Final · 2035', pitch: 240 },
};

function PixelPortrait({ speaker }: { speaker: CutsceneSpeaker }) {
  const st = SPEAKER_STYLES[speaker];
  return (
    <div
      className="w-16 h-16 sm:w-20 sm:h-20 border-[3px] border-[#592914] shrink-0 flex items-center justify-center overflow-hidden shadow-[inset_0_0_0_2px_#c97d3b]"
      style={{ backgroundColor: st.frameBg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 16 16" className="w-full h-full" shapeRendering="crispEdges">
        {speaker === 'narrator' && (
          <g>
            <rect x="3" y="2" width="10" height="12" fill="#4a1d0f" />
            <rect x="4" y="4" width="8" height="8" fill="#fff6df" />
            <rect x="2" y="2" width="12" height="2" fill="#b82c22" />
            <rect x="2" y="12" width="12" height="2" fill="#b82c22" />
            <rect x="5" y="6" width="6" height="1" fill="#7c2d12" />
            <rect x="5" y="8" width="6" height="1" fill="#7c2d12" />
            <rect x="5" y="10" width="4" height="1" fill="#7c2d12" />
          </g>
        )}
        {speaker === 'wen' && (
          <g>
            {/* Velho Mestre Wen pixel portrait */}
            <rect x="4" y="2" width="8" height="3" fill="#262133" />
            <rect x="3" y="4" width="10" height="1" fill="#d98a2b" />
            <rect x="4" y="5" width="8" height="5" fill="#f2cda8" />
            <rect x="5" y="7" width="1" height="1" fill="#23140d" />
            <rect x="10" y="7" width="1" height="1" fill="#23140d" />
            <rect x="5" y="9" width="6" height="4" fill="#f1f5f9" />
            <rect x="6" y="13" width="4" height="1" fill="#cbd5e1" />
            <rect x="3" y="11" width="10" height="5" fill="#6b4226" />
            <rect x="7" y="12" width="2" height="4" fill="#d98a2b" />
          </g>
        )}
        {speaker === 'lin' && (
          <g>
            {/* Lin pixel portrait */}
            <rect x="4" y="2" width="8" height="3" fill="#221926" />
            <rect x="3" y="4" width="2" height="4" fill="#221926" />
            <rect x="11" y="4" width="2" height="3" fill="#221926" />
            <rect x="4" y="4" width="8" height="1" fill="#38bdf8" />
            <rect x="4" y="5" width="8" height="5" fill="#f7d2b0" />
            <rect x="5" y="7" width="1" height="2" fill="#1e141a" />
            <rect x="10" y="7" width="1" height="2" fill="#1e141a" />
            <rect x="4" y="8" width="1" height="1" fill="#f0a689" />
            <rect x="11" y="8" width="1" height="1" fill="#f0a689" />
            <rect x="3" y="10" width="10" height="2" fill="#d93829" />
            <rect x="3" y="12" width="10" height="4" fill="#2872a8" />
          </g>
        )}
        {speaker === 'student' && (
          <g>
            <rect x="4" y="2" width="8" height="3" fill="#1e2433" />
            <rect x="4" y="5" width="8" height="5" fill="#f4cdb0" />
            <rect x="5" y="7" width="1" height="1" fill="#1e141a" />
            <rect x="10" y="7" width="1" height="1" fill="#1e141a" />
            <rect x="3" y="10" width="10" height="6" fill="#3b485e" />
            <rect x="7" y="10" width="2" height="4" fill="#f1f5f9" />
            <rect x="4" y="12" width="2" height="1" fill="#e03e2d" />
          </g>
        )}
        {speaker === 'peasant' && (
          <g>
            {/* Conical bamboo hat & warm rural tunic */}
            <rect x="2" y="3" width="12" height="2" fill="#d9a14a" />
            <rect x="4" y="2" width="8" height="1" fill="#b87a2e" />
            <rect x="4" y="5" width="8" height="5" fill="#f2c9a2" />
            <rect x="5" y="7" width="1" height="1" fill="#1e141a" />
            <rect x="10" y="7" width="1" height="1" fill="#1e141a" />
            <rect x="3" y="10" width="10" height="6" fill="#5c7538" />
            <rect x="6" y="10" width="4" height="2" fill="#c83226" />
          </g>
        )}
        {speaker === 'professor' && (
          <g>
            {/* Scholarly glasses & dark academic coat */}
            <rect x="4" y="2" width="8" height="3" fill="#334155" />
            <rect x="4" y="5" width="8" height="5" fill="#f5d0b5" />
            <rect x="4" y="6" width="3" height="2" fill="#1e293b" />
            <rect x="9" y="6" width="3" height="2" fill="#1e293b" />
            <rect x="7" y="7" width="2" height="1" fill="#1e293b" />
            <rect x="3" y="10" width="10" height="6" fill="#312e81" />
            <rect x="6" y="11" width="4" height="4" fill="#f7e6bf" />
          </g>
        )}
        {speaker === 'engineer' && (
          <g>
            <rect x="3" y="2" width="10" height="4" fill="#1e2433" />
            <rect x="3" y="6" width="1" height="4" fill="#1e2433" />
            <rect x="12" y="6" width="1" height="4" fill="#1e2433" />
            <rect x="4" y="5" width="8" height="5" fill="#f7d2b0" />
            <rect x="5" y="6" width="6" height="2" fill="#2dd4bf" />
            <rect x="3" y="10" width="10" height="6" fill="#0f766e" />
            <rect x="6" y="10" width="4" height="6" fill="#e2e8f0" />
          </g>
        )}
        {speaker === 'doctor' && (
          <g>
            <rect x="4" y="2" width="8" height="3" fill="#1e2433" />
            <rect x="4" y="5" width="8" height="5" fill="#f7d2b0" />
            <rect x="5" y="7" width="1" height="1" fill="#1e141a" />
            <rect x="10" y="7" width="1" height="1" fill="#1e141a" />
            <rect x="3" y="10" width="10" height="6" fill="#f8fafc" />
            <rect x="7" y="11" width="2" height="4" fill="#16a34a" />
            <rect x="6" y="12" width="4" height="2" fill="#16a34a" />
          </g>
        )}
        {speaker === 'boss' && (
          <g>
            <rect x="2" y="1" width="3" height="3" fill="#ffd859" />
            <rect x="11" y="1" width="3" height="3" fill="#ffd859" />
            <rect x="3" y="3" width="10" height="10" fill="#9c2222" />
            <rect x="4" y="4" width="8" height="2" fill="#d98a2b" />
            <rect x="5" y="7" width="6" height="4" fill="#171c33" />
            <rect x="6" y="8" width="4" height="2" fill="#5eead4" />
            <rect x="7" y="8" width="2" height="2" fill="#fef08a" />
          </g>
        )}
      </svg>
    </div>
  );
}

function PixelSceneIllustration({ id }: { id: CutsceneId }) {
  return (
    <svg
      viewBox="0 0 240 80"
      className="w-full h-full object-cover"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {id === 'prologue' && (
        <g>
          {/* Dark Canton Harbor night, waves & approaching steamships */}
          <rect width="240" height="24" fill="#161730" />
          <rect y="24" width="240" height="24" fill="#26284a" />
          <rect y="48" width="240" height="14" fill="#3a3b61" />
          <rect x="184" y="10" width="16" height="16" fill="#fae1a5" />
          <rect x="186" y="12" width="10" height="10" fill="#fff4cc" />
          {/* Steamship in mist */}
          <rect x="132" y="44" width="56" height="10" fill="#27324a" />
          <rect x="148" y="32" width="5" height="12" fill="#46526e" />
          <rect x="164" y="34" width="4" height="10" fill="#46526e" />
          <rect x="148" y="34" width="5" height="2" fill="#d98a2b" />
          <rect x="140" y="47" width="3" height="2" fill="#ffd859" />
          <rect x="152" y="47" width="3" height="2" fill="#ffd859" />
          <rect x="172" y="47" width="3" height="2" fill="#ffd859" />
          <rect x="150" y="24" width="8" height="6" fill="#94a3b8" opacity="0.35" />
          <rect x="158" y="20" width="10" height="5" fill="#94a3b8" opacity="0.25" />
          {/* Wooden pier + warm lantern on left */}
          <rect x="0" y="54" width="76" height="26" fill="#472816" />
          <rect x="0" y="54" width="76" height="4" fill="#8f5732" />
          <rect x="52" y="30" width="3" height="24" fill="#6e4023" />
          <rect x="52" y="30" width="12" height="2" fill="#6e4023" />
          <rect x="59" y="34" width="6" height="8" fill="#e03e2d" />
          <rect x="60" y="33" width="4" height="1" fill="#ffd859" />
          {/* Breaking pixel ocean waves */}
          <rect x="76" y="58" width="164" height="22" fill="#18324f" />
          <rect x="86" y="62" width="26" height="2" fill="#6ea2cc" />
          <rect x="132" y="66" width="34" height="2" fill="#fae1a5" />
          <rect x="180" y="62" width="28" height="2" fill="#6ea2cc" />
          <rect x="96" y="72" width="44" height="2" fill="#3b648f" />
        </g>
      )}

      {id === 't12' && (
        <g>
          {/* Sinking warship + falling Qing flag + May 4th 1919 banners */}
          <rect width="240" height="28" fill="#2a243d" />
          <rect y="28" width="240" height="26" fill="#6e3a3e" />
          <rect y="54" width="240" height="26" fill="#1f2d42" />
          {/* Tilted sinking ironclad */}
          <rect x="164" y="46" width="42" height="9" fill="#1c2233" />
          <rect x="176" y="36" width="5" height="10" fill="#2e3852" />
          <rect x="174" y="28" width="10" height="7" fill="#f97316" />
          <rect x="180" y="22" width="12" height="6" fill="#64748b" />
          {/* Fallen Qing yellow flag */}
          <rect x="18" y="64" width="26" height="6" fill="#d99b26" />
          {/* Rising 4 de Maio 1919 student banners */}
          <rect x="66" y="28" width="2" height="44" fill="#e2e8f0" />
          <rect x="68" y="30" width="38" height="14" fill="#f6e4bc" />
          <rect x="72" y="35" width="30" height="4" fill="#b82c22" />
          <rect x="116" y="34" width="2" height="38" fill="#e2e8f0" />
          <rect x="118" y="36" width="30" height="12" fill="#c83226" />
          <rect x="122" y="41" width="22" height="2" fill="#ffe885" />
        </g>
      )}

      {id === 't23' && (
        <g>
          {/* Warlord tracks -> Sichuan Snow Peaks, Luding Bridge & Yan'an Campfires */}
          <rect width="240" height="34" fill="#2b4470" />
          <rect y="34" width="240" height="46" fill="#5c84b5" />
          <polygon points="10,80 56,18 104,80" fill="#314963" />
          <polygon points="56,18 40,40 72,40" fill="#f0f7ff" />
          <polygon points="116,80 174,14 232,80" fill="#283d54" />
          <polygon points="174,14 154,38 194,38" fill="#f0f7ff" />
          {/* Campfire glow in foreground */}
          <rect x="98" y="66" width="24" height="6" fill="#5c3317" />
          <rect x="104" y="56" width="12" height="10" fill="#f97316" />
          <rect x="107" y="58" width="6" height="6" fill="#fef08a" />
          {/* Suspension bridge chain line */}
          <rect x="0" y="62" width="90" height="3" fill="#29303d" />
          <rect x="130" y="62" width="110" height="3" fill="#29303d" />
        </g>
      )}

      {id === 't34' && (
        <g>
          {/* Snow peaks -> Tiananmen with glowing red lanterns (1949) */}
          <rect width="84" height="80" fill="#3a5d8a" />
          <rect x="84" width="156" height="80" fill="#7c2320" />
          <polygon points="0,80 34,20 72,80" fill="#314963" />
          <polygon points="34,20 22,40 46,40" fill="#f0f7ff" />
          <rect x="94" y="44" width="132" height="36" fill="#9c2222" />
          <rect x="108" y="56" width="12" height="24" fill="#2b0e0e" />
          <rect x="134" y="56" width="12" height="24" fill="#2b0e0e" />
          <rect x="160" y="56" width="12" height="24" fill="#2b0e0e" />
          <rect x="186" y="56" width="12" height="24" fill="#2b0e0e" />
          <rect x="88" y="34" width="144" height="10" fill="#d98a2b" />
          <rect x="100" y="24" width="120" height="10" fill="#f5b83d" />
          {[104, 130, 156, 182, 208].map((lx) => (
            <g key={lx}>
              <rect x={lx} y="46" width="8" height="9" fill="#ef4444" />
              <rect x={lx + 1} y="45" width="6" height="1" fill="#ffe885" />
              <rect x={lx + 1} y="55" width="6" height="1" fill="#ffe885" />
            </g>
          ))}
        </g>
      )}

      {id === 't45' && (
        <g>
          {/* Stormy sky, flying Dazibao posters & besieged university library (1966) */}
          <rect width="240" height="34" fill="#471e26" />
          <rect y="34" width="240" height="46" fill="#7c2d2d" />
          <rect x="76" y="28" width="88" height="52" fill="#4a342e" />
          <rect x="66" y="22" width="108" height="8" fill="#2d3345" />
          <rect x="90" y="40" width="16" height="22" fill="#e3c38a" />
          <rect x="134" y="40" width="16" height="22" fill="#e3c38a" />
          {/* Flying Dazibao papers & megaphone */}
          <rect x="18" y="18" width="14" height="16" fill="#f6e4bc" />
          <rect x="42" y="38" width="12" height="14" fill="#ffd859" />
          <rect x="192" y="22" width="14" height="14" fill="#f6e4bc" />
          <rect x="206" y="42" width="12" height="14" fill="#fca5a5" />
        </g>
      )}

      {id === 't56' && (
        <g>
          {/* Opening university gates -> Shenzhen coastal cranes & rising towers (1978) */}
          <rect width="240" height="34" fill="#285275" />
          <rect y="34" width="240" height="46" fill="#75a8bf" />
          {/* University gate on left */}
          <rect x="20" y="32" width="6" height="48" fill="#e8d8ba" />
          <rect x="64" y="32" width="6" height="48" fill="#e8d8ba" />
          <rect x="14" y="26" width="62" height="6" fill="#a82820" />
          <rect x="26" y="34" width="38" height="46" fill="#fef08a" opacity="0.28" />
          {/* Shenzhen gantry crane & towers on right */}
          <rect x="118" y="24" width="32" height="56" fill="#1e354d" />
          <rect x="166" y="18" width="6" height="62" fill="#f59e0b" />
          <rect x="146" y="20" width="64" height="5" fill="#dc2626" />
          <rect x="192" y="25" width="2" height="22" fill="#334155" />
          <rect x="182" y="47" width="22" height="10" fill="#0284c7" />
        </g>
      )}

      {id === 't67' && (
        <g>
          {/* High-speed Maglev 350 km/h, rural telemedicine dome & solar horizon (2001–2035) */}
          <rect width="240" height="32" fill="#1b264f" />
          <rect y="32" width="240" height="26" fill="#3c4c80" />
          <rect y="58" width="240" height="22" fill="#234e52" />
          {/* Rural Telemedicine Bio-Dome */}
          <rect x="24" y="40" width="38" height="24" fill="#2dd4bf" />
          <rect x="38" y="46" width="10" height="4" fill="#ffffff" />
          <rect x="41" y="43" width="4" height="10" fill="#ffffff" />
          {/* Solar panel array */}
          <rect x="86" y="48" width="24" height="12" fill="#0284c7" />
          <rect x="116" y="48" width="24" height="12" fill="#0284c7" />
          {/* Shanghai tower + Maglev streak */}
          <rect x="184" y="16" width="24" height="48" fill="#1e2547" />
          <rect x="194" y="16" width="4" height="48" fill="#5eead4" />
          <rect x="0" y="64" width="240" height="5" fill="#1a203b" />
          <rect x="52" y="60" width="84" height="5" fill="#f0f7ff" />
          <rect x="60" y="62" width="68" height="2" fill="#38bdf8" />
        </g>
      )}

      {id === 'boss_intro' && (
        <g>
          {/* Futuristic Shanghai rooftop, Maglev trains & orbital satellites (2026) */}
          <rect width="240" height="30" fill="#161833" />
          <rect y="30" width="240" height="30" fill="#292854" />
          <rect y="60" width="240" height="20" fill="#3f3363" />
          {/* Orbital satellites */}
          <rect x="44" y="12" width="5" height="2" fill="#38bdf8" />
          <rect x="53" y="12" width="5" height="2" fill="#38bdf8" />
          <rect x="49" y="11" width="4" height="4" fill="#ffd859" />
          <rect x="182" y="10" width="5" height="2" fill="#5eead4" />
          <rect x="191" y="10" width="5" height="2" fill="#5eead4" />
          <rect x="187" y="9" width="4" height="4" fill="#ffd859" />
          {/* Pixel Shanghai skyline */}
          <rect x="28" y="26" width="4" height="54" fill="#20254a" />
          <rect x="24" y="36" width="12" height="10" fill="#e04f6c" />
          <rect x="58" y="34" width="24" height="46" fill="#1b2042" />
          <rect x="166" y="28" width="28" height="52" fill="#1b2042" />
          {/* Maglev streak */}
          <rect x="0" y="60" width="240" height="4" fill="#222c52" />
          <rect x="40" y="57" width="62" height="4" fill="#e2f1ff" />
          <rect x="46" y="59" width="50" height="2" fill="#38bdf8" />
          {/* Núcleo do Equilíbrio silhouette center */}
          <rect x="106" y="24" width="28" height="24" fill="#9c2222" />
          <rect x="104" y="22" width="32" height="4" fill="#ffd859" />
          <rect x="114" y="32" width="12" height="8" fill="#171c33" />
          <rect x="117" y="34" width="6" height="4" fill="#5eead4" />
        </g>
      )}

      {id === 'epilogue' && (
        <g>
          {/* 4-Era Timeline illuminated by Rising Sun (1839–2026) */}
          <rect width="240" height="26" fill="#332e54" />
          <rect y="26" width="240" height="24" fill="#9c4836" />
          <rect y="50" width="240" height="30" fill="#e89b43" />
          {/* Rising pixel sun */}
          <rect x="96" y="34" width="48" height="32" fill="#ffe89c" />
          <rect x="104" y="28" width="32" height="8" fill="#ffe89c" />
          {/* Era 1: Canton Pagoda */}
          <rect x="10" y="52" width="36" height="28" fill="#362226" />
          <rect x="4" y="48" width="48" height="5" fill="#4f3236" />
          {/* Era 2: Snow Mountain */}
          <polygon points="56,80 86,34 116,80" fill="#3b4d63" />
          <polygon points="86,34 76,50 96,50" fill="#f0f7ff" />
          {/* Era 3: Furnace & Rice Terraces */}
          <rect x="128" y="46" width="18" height="34" fill="#4f2922" />
          <rect x="148" y="58" width="32" height="22" fill="#466e31" />
          {/* Era 4: Modern Skyscrapers & Maglev */}
          <rect x="188" y="32" width="16" height="48" fill="#1e274a" />
          <rect x="208" y="24" width="20" height="56" fill="#1a2140" />
          <rect x="182" y="62" width="58" height="3" fill="#5eead4" />
        </g>
      )}
    </svg>
  );
}

export function CutsceneOverlay({ cutscene, onComplete, onAdvanceBlip }: CutsceneOverlayProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const readyAtRef = useRef<number>(performance.now() + 220);

  useEffect(() => {
    setLineIndex(0);
    readyAtRef.current = performance.now() + 220;
  }, [cutscene.id]);

  const currentLine = cutscene.lines[lineIndex] ?? cutscene.lines[0];
  const isLastLine = lineIndex >= cutscene.lines.length - 1;
  const style = SPEAKER_STYLES[currentLine.speaker];

  const handleNext = () => {
    if (performance.now() < readyAtRef.current) return;
    if (isLastLine) {
      onComplete();
    } else {
      const nextIdx = lineIndex + 1;
      setLineIndex(nextIdx);
      onAdvanceBlip(SPEAKER_STYLES[cutscene.lines[nextIdx].speaker].pitch);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (performance.now() < readyAtRef.current) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cutscene-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
      style={{ backgroundColor: 'rgba(18, 14, 28, 0.90)' }}
    >
      <div className="w-full max-w-4xl max-h-[94dvh] sv-wood-box overflow-hidden flex flex-col">
        {/* Top Carved Wood Header */}
        <div className="px-3.5 py-2 sm:px-5 sm:py-3 bg-[#6b361a] text-[#fdf2d6] border-b-[3px] border-[#421e0d] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-mono-num font-bold text-[#ffd859] tracking-wider">
              {cutscene.actLabel} · {cutscene.yearLabel}
            </div>
            <h2 id="cutscene-title" className="font-display text-sm sm:text-lg font-bold text-[#fffaf0] truncate">
              {cutscene.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="sv-btn-wood px-2.5 py-1.5 sm:px-3 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pular [Esc]
          </button>
        </div>

        {/* Crisp Pixel-Art Illustrated Stage Window (adapts on short mobile landscape heights) */}
        <div className="relative w-full h-28 sm:h-40 md:h-56 max-h-[30dvh] bg-[#141428] border-b-[3px] border-[#592914] overflow-hidden shrink-0">
          <PixelSceneIllustration id={cutscene.id} />
          <div
            className="absolute inset-x-0 bottom-0 px-3.5 sm:px-5 py-1.5 sm:py-2 text-[11px] sm:text-xs text-[#fff4d1] font-medium line-clamp-2"
            style={{
              background: 'linear-gradient(to top, rgba(20, 14, 24, 0.92), rgba(20, 14, 24, 0))',
            }}
          >
            {cutscene.sceneDescription}
          </div>
        </div>

        {/* Stardew-Style Parchment Dialogue Box */}
        <div className="p-3.5 sm:p-6 bg-[#f6e4bc] text-[#3b1f10] overflow-y-auto">
          <div className="flex items-start gap-3 sm:gap-4">
            <PixelPortrait speaker={currentLine.speaker} />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="font-display text-sm sm:text-base font-bold" style={{ color: style.nameColor }}>
                  {currentLine.speakerName}
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-[#7a4f2d]">
                  {currentLine.mood ? `(${currentLine.mood})` : style.role}
                </span>
              </div>
              <p className="mt-1.5 sm:mt-2 text-sm sm:text-base leading-relaxed font-medium text-[#2d160a] min-h-[3.2rem] sm:min-h-[4.2rem]">
                {currentLine.text}
              </p>
            </div>
          </div>

          <div className="mt-3.5 sm:mt-5 pt-3 sm:pt-4 border-t-2 border-[#c99e63] flex items-center justify-between gap-3">
            <div className="text-xs font-mono-num font-bold text-[#7a4f2d]">
              Diálogo {lineIndex + 1} / {cutscene.lines.length}
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="sv-btn-primary px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-display font-bold tracking-wide cursor-pointer whitespace-nowrap"
            >
              {isLastLine
                ? cutscene.id === 'epilogue'
                  ? 'Concluir Crônica'
                  : cutscene.id === 'boss_intro'
                  ? 'Enfrentar Chefe'
                  : 'Avançar'
                : 'Próximo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
