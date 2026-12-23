import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Eye,
  Map as MapIcon,
  Navigation,
  PhoneCall,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CrossSectionModal } from './components/CrossSectionModal';
import { CoHaiQuizBox, DialogueBox } from './components/DialogueBox';
import { MapAndHelpModal } from './components/MapAndHelpModal';
import { SummaryModal } from './components/SummaryModal';
import { audioManager } from './game/audio';
import {
  STAGE1_CALL_LINE,
  STAGE2_COBA_LINES,
  STAGE3_MY_LINES,
  STAGE4_INTRO_LINE,
} from './game/storyData';
import type {
  CameraMode,
  DialogueLine,
  EngineHudSnapshot,
  GameStage,
  InteractTargetId,
  QuizResult,
  SpeakerId,
} from './game/types';
import { VillageEngine } from './game/VillageEngine';

const DEFAULT_SNAPSHOT: EngineHudSnapshot = {
  nearTarget: null,
  nearDistance: 0,
  zoneLabel: 'Phòng ngủ',
  waypoint: {
    visible: false,
    onScreen: false,
    x: 0,
    y: 0,
    angleRad: 0,
    distance: 0,
    label: '',
  },
  playerMap: { x: -24, z: 9.4, yaw: 0.35 },
  cinematicActive: false,
};

function stageToGameTime(stage: GameStage): string {
  switch (stage) {
    case 'title':
    case 'stage1_wake':
    case 'stage1_call':
      return '08:45';
    case 'stage2_coba':
      return '08:55';
    case 'stage3_my':
      return '09:12';
    case 'stage4_cohai':
      return '09:32';
    case 'stage5_summary':
      return '09:50';
  }
}

function stageToObjective(stage: GameStage, answeredCall: boolean): string {
  switch (stage) {
    case 'stage1_wake':
    case 'stage1_call':
      return answeredCall
        ? 'Rời khỏi phòng ngủ chạy ra nhà Cô Ba'
        : 'Nhấn "Nghe máy" trả lời cuộc gọi của Má';
    case 'stage2_coba':
      return 'Chạy ra mé sông gặp Cô Ba nghe kể chuyện';
    case 'stage3_my':
      return 'Đi về phía đông tới trạm khảo sát gặp Chuyên gia My';
    case 'stage4_cohai':
      return 'Quay lại đường làng gặp Cô Hai đang lo lắng';
    case 'stage5_summary':
      return 'Hoàn thành câu chuyện & cẩm nang an toàn';
    default:
      return '';
  }
}

function targetInteractLabel(target: InteractTargetId): string {
  switch (target) {
    case 'phone':
      return 'Nghe điện thoại của Má';
    case 'coba':
      return 'Hỏi thăm Cô Ba';
    case 'my':
      return 'Trò chuyện với Chuyên gia My';
    case 'cohai':
      return 'Giải đáp cho Cô Hai';
    default:
      return '';
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VillageEngine | null>(null);

  const [stage, setStage] = useState<GameStage>('title');
  const [eyelidsOpen, setEyelidsOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('third');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [speakingSpeaker, setSpeakingSpeaker] = useState<SpeakerId | null>(null);
  const [hud, setHud] = useState<EngineHudSnapshot>(DEFAULT_SNAPSHOT);

  // Active dialogue state
  const [activeLines, setActiveLines] = useState<DialogueLine[] | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [dialogueDoneAction, setDialogueDoneAction] = useState<'after_call' | 'after_coba' | 'after_my' | 'start_quiz' | null>(null);
  const [quizActive, setQuizActive] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);

  // Modals / features
  const [crossSectionOpen, setCrossSectionOpen] = useState(false);
  const [crossSectionUnlocked, setCrossSectionUnlocked] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [showIncomingCall, setShowIncomingCall] = useState(false);
  const [landslideNotice, setLandslideNotice] = useState(false);
  const [webglError, setWebglError] = useState(false);

  // Stable refs for engine callbacks
  const stageRef = useRef<GameStage>(stage);
  const lockRef = useRef<boolean>(false);
  stageRef.current = stage;

  const openDialogue = useCallback(
    (
      lines: DialogueLine[],
      doneAction: 'after_call' | 'after_coba' | 'after_my' | 'start_quiz',
    ) => {
      setActiveLines(lines);
      setLineIndex(0);
      setDialogueDoneAction(doneAction);
      audioManager.speak(lines[0].speaker, lines[0].text);
    },
    [],
  );

  const handleInteract = useCallback(
    (target: InteractTargetId) => {
      if (!target || lockRef.current) return;
      audioManager.unlock();
      if (target === 'phone') {
        audioManager.stopRingtone();
        setShowIncomingCall(false);
        openDialogue([STAGE1_CALL_LINE], 'after_call');
      } else if (target === 'coba') {
        openDialogue(STAGE2_COBA_LINES, 'after_coba');
      } else if (target === 'my') {
        openDialogue(STAGE3_MY_LINES, 'after_my');
      } else if (target === 'cohai') {
        openDialogue([STAGE4_INTRO_LINE], 'start_quiz');
      }
    },
    [openDialogue],
  );

  const handleInteractRef = useRef(handleInteract);
  handleInteractRef.current = handleInteract;

  // Mount Three.js scene once
  useEffect(() => {
    if (!canvasMountRef.current) return;
    let engine: VillageEngine;
    try {
      engine = new VillageEngine(canvasMountRef.current, {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onEnterLandslideZone: () => {
          setLandslideNotice(true);
          window.setTimeout(() => setLandslideNotice(false), 4200);
        },
        onEnterCoHaiZone: () => {
          if (stageRef.current === 'stage4_cohai' && !lockRef.current) {
            handleInteractRef.current('cohai');
          }
        },
        onQuickInteract: (target) => {
          handleInteractRef.current(target);
        },
      });
      engineRef.current = engine;
    } catch {
      setWebglError(true);
      return;
    }

    audioManager.setSpeakingListener((speaker) => {
      setSpeakingSpeaker(speaker);
      engine.setSpeakingSpeaker(speaker);
    });

    const onKeyV = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'KeyV') {
        setCameraMode((prev) => {
          const next = prev === 'third' ? 'first' : 'third';
          engine.setCameraMode(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyV);

    return () => {
      window.removeEventListener('keydown', onKeyV);
      audioManager.setSpeakingListener(null);
      audioManager.dispose();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync stage and interaction lock into VillageEngine
  useEffect(() => {
    engineRef.current?.setStage(stage);
  }, [stage]);

  useEffect(() => {
    const locked =
      Boolean(activeLines) || quizActive || crossSectionOpen || mapOpen || stage === 'title' || stage === 'stage5_summary';
    lockRef.current = locked;
    engineRef.current?.setInteractionLocked(locked);
  }, [activeLines, quizActive, crossSectionOpen, mapOpen, stage]);

  const handleStartGame = () => {
    audioManager.unlock();
    setStage('stage1_wake');
    setEyelidsOpen(false);
    setShowIncomingCall(false);
    window.setTimeout(() => {
      setEyelidsOpen(true);
    }, 120);
    window.setTimeout(() => {
      setStage('stage1_call');
      setShowIncomingCall(true);
      audioManager.startRingtone();
    }, 1350);
  };

  const handleAnswerPhone = () => {
    handleInteract('phone');
  };

  const handleDialogueNext = () => {
    if (!activeLines) return;
    if (lineIndex + 1 < activeLines.length) {
      const nextIdx = lineIndex + 1;
      setLineIndex(nextIdx);
      audioManager.speak(activeLines[nextIdx].speaker, activeLines[nextIdx].text);
      return;
    }

    audioManager.stopSpeech();
    const action = dialogueDoneAction;
    setActiveLines(null);
    setDialogueDoneAction(null);

    if (action === 'after_call') {
      setStage('stage2_coba');
    } else if (action === 'after_coba') {
      setStage('stage3_my');
    } else if (action === 'after_my') {
      setCrossSectionUnlocked(true);
      setCrossSectionOpen(true);
    } else if (action === 'start_quiz') {
      setQuizActive(true);
    }
  };

  const handleCloseCrossSection = () => {
    setCrossSectionOpen(false);
    if (stage === 'stage3_my') {
      setStage('stage4_cohai');
    }
  };

  const handleToggleTts = () => {
    setTtsEnabled((prev) => {
      const next = !prev;
      audioManager.setTtsEnabled(next);
      return next;
    });
  };

  const handleToggleCamera = () => {
    setCameraMode((prev) => {
      const next = prev === 'third' ? 'first' : 'third';
      engineRef.current?.setCameraMode(next);
      return next;
    });
  };

  const handleQuizComplete = (result: QuizResult) => {
    audioManager.stopSpeech();
    setQuizActive(false);
    setQuizResult(result);
    setStage('stage5_summary');
  };

  const handleReplay = () => {
    audioManager.stopSpeech();
    audioManager.stopRingtone();
    setQuizResult(null);
    setQuizActive(false);
    setActiveLines(null);
    setCrossSectionOpen(false);
    setCrossSectionUnlocked(false);
    setMapOpen(false);
    setShowIncomingCall(false);
    setEyelidsOpen(false);
    engineRef.current?.resetForReplay();
    setStage('stage1_wake');
    window.setTimeout(() => setEyelidsOpen(true), 120);
    window.setTimeout(() => {
      setStage('stage1_call');
      setShowIncomingCall(true);
      audioManager.startRingtone();
    }, 1350);
  };

  const canInteractNow =
    Boolean(hud.nearTarget) &&
    !activeLines &&
    !quizActive &&
    !crossSectionOpen &&
    !mapOpen &&
    !showIncomingCall &&
    stage !== 'title' &&
    stage !== 'stage5_summary';

  const currentLine = activeLines ? activeLines[lineIndex] : null;
  const isAtEndOfMyLines =
    dialogueDoneAction === 'after_my' &&
    activeLines !== null &&
    lineIndex === activeLines.length - 1;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#dce8ec]">
      {/* Isolated Full-Viewport WebGL Mount */}
      <div ref={canvasMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {webglError && (
        <div className="fixed inset-0 z-50 bg-[#faf8f4] flex items-center justify-center p-6 text-center">
          <div className="max-w-md">
            <h1 className="text-xl font-bold text-[#1c2833] mb-2">
              Không thể khởi tạo đồ họa 3D WebGL
            </h1>
            <p className="text-sm text-[#475569]">
              Vui lòng bật tăng tốc phần cứng trong trình duyệt hoặc thử mở lại bằng Chrome/Edge/Firefox mới nhất.
            </p>
          </div>
        </div>
      )}

      {/* Stage 1 Wake-up Eyelids */}
      {stage === 'stage1_wake' && (
        <>
          <div
            className="eyelid-top fixed top-0 left-0 right-0 h-1/2 bg-[#0b1318] z-40 pointer-events-none"
            style={{
              transform: eyelidsOpen ? 'translateY(-100%)' : 'translateY(0)',
              opacity: eyelidsOpen ? 0 : 1,
            }}
          />
          <div
            className="eyelid-bottom fixed bottom-0 left-0 right-0 h-1/2 bg-[#0b1318] z-40 pointer-events-none"
            style={{
              transform: eyelidsOpen ? 'translateY(100%)' : 'translateY(0)',
              opacity: eyelidsOpen ? 0 : 1,
            }}
          />
        </>
      )}

      {/* TITLE SCREEN OVERLAY */}
      {stage === 'title' && (
        <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center sm:justify-start p-6 sm:p-14 bg-gradient-to-t sm:bg-gradient-to-r from-[#0e2029]/82 via-[#0e2029]/48 to-transparent">
          <div className="max-w-xl text-[#faf8f4]">
            <p className="text-xs sm:text-sm tracking-wide text-[#fde68a] font-medium mb-2">
              Mỹ Hội Đông, Chợ Mới, An Giang · Tháng 4/2017
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold font-serif-vn leading-tight text-balance mb-3">
              Vàm Nao 2017: Vết Nứt Bên Bờ Sông
            </h1>
            <p className="text-sm sm:text-base text-[#e2e8f0] leading-relaxed mb-7 max-w-md">
              Trò chơi nhập vai 3D tương tác tái hiện vụ sạt lở bờ sông không mưa bão, giúp bạn hiểu rõ cơ chế hố xoáy khoét hàm ếch và kỹ năng phòng tránh.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleStartGame}
                className="px-7 py-3.5 text-base font-semibold text-[#0e2029] bg-[#fbbf24] hover:bg-[#f59e0b] rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.3)] transition-colors cursor-pointer"
              >
                Bắt đầu
              </button>
              <span className="text-xs text-[#cbd5e1]">
                Bật loa để nghe giọng đọc nhân vật tiếng Việt
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MAIN IN-GAME HUD (TOP BAR) */}
      {stage !== 'title' && (
        <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          {/* Top-left minimal unboxed metadata + mission */}
          <div className="bg-[#faf8f4]/94 border border-[#1c2833]/15 rounded-lg shadow-sm px-3.5 py-2 pointer-events-auto max-w-[min(460px,82vw)]">
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <span className="font-semibold text-[#b45309] tabular-nums">
                {stageToGameTime(stage)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{hud.zoneLabel}</span>
            </div>
            <div className="text-sm font-semibold text-[#1c2833] leading-snug mt-0.5">
              {stageToObjective(stage, !showIncomingCall)}
            </div>
          </div>

          {/* Top-right functional HUD buttons */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {crossSectionUnlocked && (
              <button
                type="button"
                onClick={() => setCrossSectionOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#faf8f4] bg-[#0f766e] hover:bg-[#0d645e] rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Box className="w-3.5 h-3.5" />
                Mặt cắt 3D
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleTts}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#1c2833] bg-[#faf8f4]/94 hover:bg-white border border-[#1c2833]/15 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              title="Bật hoặc tắt giọng đọc"
            >
              {ttsEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#0f766e]" /> : <VolumeX className="w-3.5 h-3.5 text-[#94a3b8]" />}
              <span className="hidden sm:inline">{ttsEnabled ? 'Giọng đọc: Bật' : 'Giọng đọc: Tắt'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleCamera}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#1c2833] bg-[#faf8f4]/94 hover:bg-white border border-[#1c2833]/15 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              title="Đổi góc nhìn thứ nhất / thứ ba (phím V)"
            >
              <Eye className="w-3.5 h-3.5 text-[#334155]" />
              <span className="hidden sm:inline">{cameraMode === 'third' ? 'Góc nhìn 3' : 'Góc nhìn 1'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMapOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#1c2833] bg-[#faf8f4]/94 hover:bg-white border border-[#1c2833]/15 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5 text-[#334155]" />
              <span className="hidden sm:inline">Bản đồ / Phím</span>
            </button>
          </div>
        </div>
      )}

      {/* LANDSLIDE APPROACH NOTICE */}
      {landslideNotice && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 bg-[#7f1d1d]/92 text-[#fef2f2] px-4 py-2 rounded-lg text-sm font-medium shadow-md pointer-events-none">
          Hiện trường sạt lở bờ sông Vàm Nao — Nửa căn nhà Cô Ba đã trượt xuống nước
        </div>
      )}

      {/* ON-SCREEN DIRECTIONAL WAYPOINT */}
      {hud.waypoint.visible &&
        !activeLines &&
        !quizActive &&
        !crossSectionOpen &&
        !mapOpen &&
        !showIncomingCall && (
          <div
            className="fixed z-10 pointer-events-none -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${hud.waypoint.x}px`, top: `${hud.waypoint.y}px` }}
          >
            <div className="flex items-center gap-1.5 bg-[#0e2029]/88 text-[#faf8f4] border border-[#fbbf24]/50 rounded-lg px-2.5 py-1 text-xs font-medium shadow">
              {hud.waypoint.onScreen ? (
                <Compass className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
              ) : (
                <Navigation
                  className="w-3.5 h-3.5 text-[#fbbf24] shrink-0"
                  style={{ transform: `rotate(${hud.waypoint.angleRad + Math.PI / 2}rad)` }}
                />
              )}
              <span className="whitespace-nowrap">{hud.waypoint.label}</span>
              <span className="text-[#fde68a] tabular-nums">{hud.waypoint.distance}m</span>
            </div>
          </div>
        )}

      {/* INCOMING CALL CARD (STAGE 1) */}
      {showIncomingCall && stage === 'stage1_call' && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 w-[min(380px,92vw)]">
          <div className="bg-[#0f1f27]/96 border border-[#5eead4]/35 text-[#faf8f4] rounded-2xl shadow-[0_18px_46px_rgba(0,0,0,0.45)] p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-[#0f766e] mx-auto mb-3 flex items-center justify-center">
              <PhoneCall className="w-6 h-6 text-[#fef3c7]" />
            </div>
            <p className="text-xs text-[#99f6e4] mb-1">Cuộc gọi đến khẩn cấp · 08:45</p>
            <h2 className="text-xl font-bold font-serif-vn mb-4">Má</h2>
            <button
              type="button"
              onClick={handleAnswerPhone}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#16a34a] hover:bg-[#15803d] rounded-xl transition-colors cursor-pointer"
            >
              Nghe máy
            </button>
          </div>
        </div>
      )}

      {/* PROXIMITY INTERACT BUTTON */}
      {canInteractNow && hud.nearTarget && (
        <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={() => handleInteract(hud.nearTarget)}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 bg-[#faf8f4] hover:bg-white text-[#1c2833] border border-[#0f766e]/40 rounded-xl shadow-[0_10px_28px_rgba(15,23,42,0.28)] text-sm font-semibold transition-colors cursor-pointer"
          >
            <span className="px-1.5 py-0.5 text-xs font-bold bg-[#0f766e] text-white rounded">
              E
            </span>
            <span>{targetInteractLabel(hud.nearTarget)}</span>
          </button>
        </div>
      )}

      {/* MOBILE / TOUCH QUICK D-PAD */}
      {stage !== 'title' &&
        !activeLines &&
        !quizActive &&
        !crossSectionOpen &&
        !mapOpen &&
        !showIncomingCall && (
          <div className="fixed bottom-5 left-4 z-20 grid grid-cols-3 gap-1 sm:hidden">
            <div />
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualInput(0, 1)}
              onPointerUp={() => engineRef.current?.setVirtualInput(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualInput(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#faf8f4]/88 border border-[#1c2833]/20 text-[#1c2833] font-bold"
            >
              ↑
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualInput(-1, 0)}
              onPointerUp={() => engineRef.current?.setVirtualInput(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualInput(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#faf8f4]/88 border border-[#1c2833]/20 text-[#1c2833] font-bold"
            >
              ←
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualInput(0, -1)}
              onPointerUp={() => engineRef.current?.setVirtualInput(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualInput(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#faf8f4]/88 border border-[#1c2833]/20 text-[#1c2833] font-bold"
            >
              ↓
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualInput(1, 0)}
              onPointerUp={() => engineRef.current?.setVirtualInput(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualInput(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#faf8f4]/88 border border-[#1c2833]/20 text-[#1c2833] font-bold"
            >
              →
            </button>
          </div>
        )}

      {/* SUBTLE DESKTOP KEY HINT */}
      {stage !== 'title' &&
        !activeLines &&
        !quizActive &&
        !crossSectionOpen &&
        !mapOpen &&
        !showIncomingCall &&
        !canInteractNow && (
          <div className="hidden sm:block fixed bottom-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-xs text-[#faf8f4] bg-[#0e2029]/72 px-3 py-1 rounded-md">
            WASD / Mũi tên: Di chuyển · Kéo chuột: Xoay camera · V: Đổi góc nhìn · E: Tương tác
          </div>
        )}

      {/* ACTIVE DIALOGUE BOX */}
      {currentLine && !crossSectionOpen && (
        <DialogueBox
          line={currentLine}
          speakingSpeaker={speakingSpeaker}
          currentIndex={lineIndex}
          totalLines={activeLines?.length ?? 1}
          nextLabel={
            dialogueDoneAction === 'after_my' && isAtEndOfMyLines
              ? 'Mở mô phỏng Mặt cắt 3D'
              : dialogueDoneAction === 'start_quiz'
                ? 'Trả lời Cô Hai'
                : 'Tiếp tục'
          }
          onNext={handleDialogueNext}
          extraAction={
            isAtEndOfMyLines ? undefined : dialogueDoneAction === 'after_my' ? (
              <button
                type="button"
                onClick={() => {
                  audioManager.stopSpeech();
                  setActiveLines(null);
                  setDialogueDoneAction(null);
                  setCrossSectionUnlocked(true);
                  setCrossSectionOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-[#0f766e] border border-[#0f766e]/30 hover:bg-[#0f766e]/10 rounded-lg transition-colors cursor-pointer"
              >
                Xem Mặt cắt 3D ngay
              </button>
            ) : undefined
          }
        />
      )}

      {/* STAGE 4 CO HAI QUIZ */}
      {quizActive && !crossSectionOpen && (
        <CoHaiQuizBox
          speakingSpeaker={speakingSpeaker}
          onComplete={handleQuizComplete}
        />
      )}

      {/* INTERACTIVE 3D CROSS-SECTION MODAL */}
      {crossSectionOpen && (
        <CrossSectionModal
          onClose={handleCloseCrossSection}
          closeLabel={stage === 'stage3_my' ? 'Tiếp tục đi gặp Cô Hai' : 'Đóng mô phỏng'}
        />
      )}

      {/* MAP & HELP MODAL */}
      {mapOpen && (
        <MapAndHelpModal
          playerMap={hud.playerMap}
          stage={stage}
          onTeleport={(target) => engineRef.current?.teleportNear(target)}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* STAGE 5 SUMMARY & HANDBOOK */}
      {stage === 'stage5_summary' && quizResult && !crossSectionOpen && (
        <SummaryModal
          result={quizResult}
          onReplay={handleReplay}
          onOpenCrossSection={() => setCrossSectionOpen(true)}
        />
      )}
    </div>
  );
}
