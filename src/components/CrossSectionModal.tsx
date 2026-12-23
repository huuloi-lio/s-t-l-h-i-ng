import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Shield, X } from 'lucide-react';
import { CrossSectionEngine } from '../game/CrossSectionEngine';
import type { CrossSectionParams, CrossSectionStatus } from '../game/types';

interface CrossSectionModalProps {
  onClose: () => void;
  closeLabel?: string;
}

export function CrossSectionModal({
  onClose,
  closeLabel = 'Quay lại bờ sông',
}: CrossSectionModalProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CrossSectionEngine | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [params, setParams] = useState<CrossSectionParams>({
    flowSpeed: 0.48,
    scourDepth: 0.35,
    waterDrop: 0.15,
    withRevetment: false,
  });
  const [status, setStatus] = useState<CrossSectionStatus>({
    riskLevel: 'medium',
    riskLabel: 'Cảnh báo — Bắt đầu xói chân bờ',
    undercutPercent: 32,
    collapsed: false,
  });

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new CrossSectionEngine(mountRef.current, (nextStatus) => {
      setStatus(nextStatus);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setParams(params);
  }, [params]);

  const handleReset = () => {
    setParams({ flowSpeed: 0.45, scourDepth: 0.3, waterDrop: 0.15, withRevetment: false });
    engineRef.current?.resetSimulation();
  };

  const riskColor =
    status.riskLevel === 'collapsed' || status.riskLevel === 'critical'
      ? '#fca5a5'
      : status.riskLevel === 'high'
        ? '#fdba74'
        : status.riskLevel === 'medium'
          ? '#fde047'
          : '#6ee7b7';

  return (
    <div className="fixed inset-0 z-50 bg-[#0f1f27] flex flex-col">
      {/* Dedicated Full-Viewport 3D Canvas */}
      <div ref={mountRef} className="w-full h-full relative" />

      {/* Minimal Top Bar */}
      <div className="fixed top-3 left-3 right-3 flex items-start justify-between gap-4 pointer-events-none">
        <div className="bg-[#0b181f]/90 border border-white/15 rounded-lg px-4 py-2.5 pointer-events-auto">
          <div className="text-[15px] font-semibold text-[#f8fafc] font-serif-vn">
            Mặt cắt 3D Lòng sông Vàm Nao
          </div>
          <div className="text-xs text-[#cbd5e1] mt-0.5 flex flex-wrap items-center gap-x-2">
            <span>Kéo chuột để xoay góc nhìn dưới mặt nước</span>
            <span aria-hidden="true">·</span>
            <span style={{ color: riskColor }} className="font-semibold">
              {status.riskLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0f1f27] bg-[#faf8f4] hover:bg-white rounded-lg shadow transition-colors pointer-events-auto whitespace-nowrap cursor-pointer"
        >
          <X className="w-4 h-4" />
          {closeLabel}
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (zero viewport occlusion) */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[min(920px,95vw)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#e2e8f0] bg-[#0b181f]/92 border border-white/15 rounded-t-lg hover:bg-[#152832] transition-colors cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Thu gọn bảng điều khiển' : 'Mở bảng điều khiển'}
        </button>

        {dockOpen && (
          <div className="w-full pointer-events-auto bg-[#faf8f4]/96 border border-[#1c2833]/20 rounded-xl shadow-[0_14px_38px_rgba(0,0,0,0.45)] p-4">
            <div className="grid sm:grid-cols-3 gap-4 mb-3">
              <label className="block">
                <div className="flex justify-between text-xs font-medium text-[#1c2833] mb-1.5">
                  <span>Tốc độ dòng chảy</span>
                  <span className="tabular-nums text-[#0f766e]">
                    {Math.round(params.flowSpeed * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1}
                  step={0.01}
                  value={params.flowSpeed}
                  onChange={(e) => setParams((p) => ({ ...p, flowSpeed: Number(e.target.value) }))}
                  className="vn-slider w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-medium text-[#1c2833] mb-1.5">
                  <span>Độ sâu hố xoáy</span>
                  <span className="tabular-nums text-[#0f766e]">
                    {Math.round(params.scourDepth * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.scourDepth}
                  onChange={(e) => setParams((p) => ({ ...p, scourDepth: Number(e.target.value) }))}
                  className="vn-slider w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-medium text-[#1c2833] mb-1.5">
                  <span>Mực nước rút nhanh</span>
                  <span className="tabular-nums text-[#0f766e]">
                    {Math.round(params.waterDrop * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.waterDrop}
                  onChange={(e) => setParams((p) => ({ ...p, waterDrop: Number(e.target.value) }))}
                  className="vn-slider w-full"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1c2833]/12">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPreset('overview')}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#1c2833]/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Tổng thể
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPreset('undercut')}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#1c2833]/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Soi hàm ếch
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPreset('scour')}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#1c2833]/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  Đáy hố xoáy
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#475569] tabular-nums mr-1">
                  Độ khoét hàm ếch: <strong>{status.undercutPercent}%</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setParams((p) => ({ ...p, withRevetment: !p.withRevetment }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    params.withRevetment
                      ? 'bg-[#0f766e] text-white border-[#0f766e]'
                      : 'bg-white text-[#1c2833] border-[#1c2833]/20 hover:bg-[#f1f5f9]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  {params.withRevetment ? 'Đã lắp kè hộ chân' : 'Thử lắp kè hộ chân'}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#334155] bg-[#e2e8f0] hover:bg-[#cbd5e1] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Đặt lại
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
