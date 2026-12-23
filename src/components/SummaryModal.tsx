import React from 'react';
import { Box, RotateCcw } from 'lucide-react';
import { HISTORICAL_FACT, SAFETY_CHECKLIST } from '../game/storyData';
import type { QuizResult } from '../game/types';

interface SummaryModalProps {
  result: QuizResult;
  onReplay: () => void;
  onOpenCrossSection: () => void;
}

export function SummaryModal({
  result,
  onReplay,
  onOpenCrossSection,
}: SummaryModalProps) {
  const total = result.q1Score + result.q2Score + result.q3Score + result.q4Score;

  const myComment =
    total >= 85
      ? 'Xuất sắc! Em nắm rất chắc cơ chế sạt lở hàm ếch trên sông Vàm Nao và biết cách bảo vệ bà con an toàn.'
      : total >= 60
        ? 'Làm tốt lắm! Em đã hiểu được phần lớn nguyên nhân sạt lở và dấu hiệu cảnh báo. Xem thêm mặt cắt 3D để nhớ kỹ hơn nhé!'
        : 'Cảm ơn em đã nhiệt tình tìm hiểu cùng bà con. Em hãy mở lại mô phỏng Mặt cắt 3D để quan sát rõ hố xoáy khoét hàm ếch nhé!';

  return (
    <div className="fixed inset-0 z-40 bg-[#0f172a]/65 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-[min(740px,96vw)] max-h-[90vh] overflow-y-auto bg-[#faf8f4] border border-[#1c2833]/20 rounded-xl shadow-[0_20px_54px_rgba(0,0,0,0.35)] p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#1c2833]/12 pb-4 mb-5">
          <div>
            <p className="text-xs font-medium text-[#0f766e] mb-1">
              Hoàn thành hành trình · Mỹ Hội Đông, An Giang
            </p>
            <h2 className="text-2xl font-bold text-[#1c2833] font-serif-vn">
              Tổng kết & Cẩm nang An toàn
            </h2>
          </div>
          <div className="text-right">
            <span className="text-3xl font-bold text-[#0f766e] tabular-nums">{total}</span>
            <span className="text-base text-[#64748b] tabular-nums"> / 100 điểm</span>
          </div>
        </div>

        {/* Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-sm">
          <div className="bg-white border border-[#1c2833]/10 rounded-lg p-3">
            <div className="text-xs text-[#64748b]">Câu 1 · Giải thích</div>
            <div className="text-lg font-bold text-[#1c2833] tabular-nums mt-0.5">
              {result.q1Score}/{result.q1Max}
            </div>
          </div>
          <div className="bg-white border border-[#1c2833]/10 rounded-lg p-3">
            <div className="text-xs text-[#64748b]">Câu 2 · Dấu hiệu</div>
            <div className="text-lg font-bold text-[#1c2833] tabular-nums mt-0.5">
              {result.q2Score}/{result.q2Max}
            </div>
          </div>
          <div className="bg-white border border-[#1c2833]/10 rounded-lg p-3">
            <div className="text-xs text-[#64748b]">Câu 3 · Ứng phó</div>
            <div className="text-lg font-bold text-[#1c2833] tabular-nums mt-0.5">
              {result.q3Score}/{result.q3Max}
            </div>
          </div>
          <div className="bg-white border border-[#1c2833]/10 rounded-lg p-3">
            <div className="text-xs text-[#64748b]">Câu 4 · Bền vững</div>
            <div className="text-lg font-bold text-[#1c2833] tabular-nums mt-0.5">
              {result.q4Score}/{result.q4Max}
            </div>
          </div>
        </div>

        {/* Feedback */}
        <div className="space-y-3 mb-5 text-sm leading-relaxed">
          <div className="rounded-lg bg-[#e6f4f1] border border-[#0f766e]/20 p-3.5 text-[#134e4a]">
            <strong>Nhận xét từ Chuyên gia My: </strong>
            {myComment}
          </div>
          <div className="rounded-lg bg-[#fffbeb] border border-[#b45309]/20 p-3.5 text-[#78350f]">
            <strong>Cô Hai cảm ơn: </strong>
            “Cảm ơn con nhiều lắm nghen! Nhờ con giải thích rành mạch mà cô nhẹ nhõm hẳn, lại biết cách canh chừng dấu hiệu sạt lở cho cả xóm mình nữa.”
          </div>
        </div>

        {/* Real-world historical card */}
        <div className="rounded-lg bg-white border border-[#1c2833]/12 p-4 mb-5">
          <div className="text-xs text-[#b45309] font-semibold mb-1">
            Tư liệu thực tế · {HISTORICAL_FACT.location}
          </div>
          <h3 className="text-[15px] font-bold text-[#1c2833] mb-1.5 font-serif-vn">
            {HISTORICAL_FACT.title}
          </h3>
          <p className="text-sm leading-relaxed text-[#475569]">
            {HISTORICAL_FACT.summary}
          </p>
        </div>

        {/* Safety checklist */}
        <div className="mb-6">
          <h3 className="text-sm font-bold text-[#1c2833] mb-2">
            Cẩm nang phòng tránh sạt lở bờ sông
          </h3>
          <ul className="space-y-1.5 text-sm text-[#334155]">
            {SAFETY_CHECKLIST.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span className="font-semibold text-[#0f766e] tabular-nums">{i + 1}.</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#1c2833]/12">
          <button
            type="button"
            onClick={onOpenCrossSection}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0f766e] bg-[#e6f4f1] hover:bg-[#ccf0e8] border border-[#0f766e]/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Box className="w-4 h-4" />
            Xem lại mô phỏng mặt cắt hố xoáy 3D
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#faf8f4] bg-[#b45309] hover:bg-[#92400e] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Chơi lại từ đầu
          </button>
        </div>
      </div>
    </div>
  );
}
