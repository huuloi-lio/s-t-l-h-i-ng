import React from 'react';
import { X } from 'lucide-react';
import type { GameStage, PlayerMapPos } from '../game/types';

interface MapAndHelpModalProps {
  playerMap: PlayerMapPos;
  stage: GameStage;
  onTeleport: (target: 'bedroom' | 'coba' | 'my' | 'cohai') => void;
  onClose: () => void;
}

function worldToSvg(x: number, z: number) {
  // Map x in [-34..28] -> [24..376], z in [-16..14] -> [32..196]
  const sx = ((x + 34) / 62) * 352 + 24;
  const sy = ((z + 16) / 30) * 164 + 32;
  return { sx, sy };
}

export function MapAndHelpModal({
  playerMap,
  stage,
  onTeleport,
  onClose,
}: MapAndHelpModalProps) {
  const playerSvg = worldToSvg(playerMap.x, playerMap.z);
  const bedroomSvg = worldToSvg(-24, 8.8);
  const cohaiSvg = worldToSvg(-14.5, -2.0);
  const cobaSvg = worldToSvg(-4, -1.0);
  const mySvg = worldToSvg(18, -2.1);

  return (
    <div className="fixed inset-0 z-40 bg-[#0f172a]/55 flex items-center justify-center p-4">
      <div className="w-[min(560px,95vw)] bg-[#faf8f4] border border-[#1c2833]/20 rounded-xl shadow-[0_18px_48px_rgba(0,0,0,0.3)] p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-[#1c2833] font-serif-vn">
            Bản đồ làng & Hướng dẫn điều khiển
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#475569] hover:text-[#1c2833] hover:bg-[#1c2833]/10 rounded-lg cursor-pointer"
            aria-label="Đóng bản đồ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SVG Top-Down Schematic Map */}
        <svg
          viewBox="0 0 400 220"
          className="w-full h-auto rounded-lg border border-[#1c2833]/15 bg-[#d6e7b8] mb-4"
        >
          {/* Vàm Nao River curving at top */}
          <path
            d="M0,0 L400,0 L400,66 Q270,58 195,94 Q120,104 0,68 Z"
            fill="#5b9191"
          />
          <text x="16" y="24" fill="#ecfeff" fontSize="12" fontWeight="600">
            Sông Vàm Nao (hướng chảy →)
          </text>
          {/* Whirlpool marker */}
          <circle cx={cobaSvg.sx} cy="72" r="10" fill="none" stroke="#fef08a" strokeWidth="1.8" strokeDasharray="4 3" />
          <text x={cobaSvg.sx + 13} y="75" fill="#fef9c3" fontSize="9.5">
            Hố xoáy
          </text>

          {/* Village Road */}
          <rect x="0" y="118" width="400" height="22" fill="#cabba2" />
          <line x1="0" y1="129" x2="400" y2="129" stroke="#faf8f4" strokeWidth="1" strokeDasharray="6 6" opacity="0.7" />

          {/* Zone Markers */}
          <g onClick={() => { onTeleport('bedroom'); onClose(); }} className="cursor-pointer">
            <rect x={bedroomSvg.sx - 18} y={bedroomSvg.sy - 14} width="36" height="28" rx="4" fill="#3b82f6" opacity="0.88" />
            <text x={bedroomSvg.sx} y={bedroomSvg.sy + 26} textAnchor="middle" fill="#1e293b" fontSize="10" fontWeight="600">
              1. Phòng ngủ
            </text>
          </g>

          <g onClick={() => { onTeleport('coba'); onClose(); }} className="cursor-pointer">
            <rect x={cobaSvg.sx - 18} y={cobaSvg.sy - 26} width="36" height="22" rx="4" fill="#b91c1c" opacity="0.9" />
            <text x={cobaSvg.sx} y={cobaSvg.sy + 8} textAnchor="middle" fill="#7f1d1d" fontSize="10" fontWeight="600">
              2. Nhà Cô Ba
            </text>
          </g>

          <g onClick={() => { onTeleport('my'); onClose(); }} className="cursor-pointer">
            <rect x={mySvg.sx - 18} y={mySvg.sy - 26} width="36" height="22" rx="4" fill="#0f766e" opacity="0.9" />
            <text x={mySvg.sx} y={mySvg.sy + 8} textAnchor="middle" fill="#134e4a" fontSize="10" fontWeight="600">
              3. Trạm My
            </text>
          </g>

          <g onClick={() => { onTeleport('cohai'); onClose(); }} className="cursor-pointer">
            <rect x={cohaiSvg.sx - 18} y={cohaiSvg.sy - 26} width="36" height="22" rx="4" fill="#b45309" opacity="0.9" />
            <text x={cohaiSvg.sx} y={cohaiSvg.sy + 8} textAnchor="middle" fill="#78350f" fontSize="10" fontWeight="600">
              4. Nhà Cô Hai
            </text>
          </g>

          {/* Player Dot */}
          <circle cx={playerSvg.sx} cy={playerSvg.sy} r="6.5" fill="#1c2833" stroke="#faf8f4" strokeWidth="2.5" />
          <text x={playerSvg.sx} y={playerSvg.sy - 10} textAnchor="middle" fill="#1c2833" fontSize="9.5" fontWeight="700">
            Bạn ({stage === 'stage1_wake' ? '08:45' : 'Vị trí'})
          </text>
        </svg>

        <p className="text-xs text-[#64748b] mb-3">
          Mẹo: Bấm trực tiếp vào từng địa điểm trên bản đồ để di chuyển nhanh nếu cần.
        </p>

        {/* Controls Reference */}
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-[#334155] border-t border-[#1c2833]/12 pt-3">
          <div className="flex justify-between">
            <span>Di chuyển nhân vật</span>
            <strong className="text-[#1c2833]">W A S D / Mũi tên</strong>
          </div>
          <div className="flex justify-between">
            <span>Xoay góc nhìn</span>
            <strong className="text-[#1c2833]">Kéo chuột trên màn hình</strong>
          </div>
          <div className="flex justify-between">
            <span>Tương tác / Nói chuyện</span>
            <strong className="text-[#1c2833]">Phím E / Nút trên màn hình</strong>
          </div>
          <div className="flex justify-between">
            <span>Đổi góc nhìn 1 / 3</span>
            <strong className="text-[#1c2833]">Phím V</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
