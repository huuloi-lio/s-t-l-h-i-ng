export type GameStage =
  | 'title'
  | 'stage1_wake'
  | 'stage1_call'
  | 'stage2_coba'
  | 'stage3_my'
  | 'stage4_cohai'
  | 'stage5_summary';

export type SpeakerId = 'caller' | 'player' | 'coba' | 'my' | 'cohai' | 'narrator';

export type CameraMode = 'third' | 'first';

export type InteractTargetId = 'phone' | 'coba' | 'my' | 'cohai' | null;

export interface DialogueLine {
  id: string;
  speaker: SpeakerId;
  speakerLabel: string;
  text: string;
  emotion?: string;
}

export interface KeywordGroup {
  id: string;
  label: string;
  hint: string;
  keywords: string[];
}

export interface QuizOption {
  id: string;
  text: string;
  correct: boolean;
}

export interface QuizResult {
  q1Score: number;
  q1Max: number;
  q1MatchedGroups: string[];
  q1Answer: string;
  q2Score: number;
  q2Max: number;
  q2Selected: string[];
  q3Score: number;
  q3Max: number;
  q3Selected: string;
  q4Score: number;
  q4Max: number;
  q4Selected: string;
}

export interface WaypointScreenInfo {
  visible: boolean;
  onScreen: boolean;
  x: number;
  y: number;
  angleRad: number;
  distance: number;
  label: string;
}

export interface PlayerMapPos {
  x: number;
  z: number;
  yaw: number;
}

export interface EngineHudSnapshot {
  nearTarget: InteractTargetId;
  nearDistance: number;
  zoneLabel: string;
  waypoint: WaypointScreenInfo;
  playerMap: PlayerMapPos;
  cinematicActive: boolean;
}

export interface CrossSectionParams {
  flowSpeed: number; // 0.25 to 1.0
  scourDepth: number; // 0.0 to 1.0
  waterDrop: number; // 0.0 to 1.0
  withRevetment: boolean; // kè hộ chân bảo vệ
}

export interface CrossSectionStatus {
  riskLevel: 'low' | 'medium' | 'high' | 'critical' | 'collapsed';
  riskLabel: string;
  undercutPercent: number;
  collapsed: boolean;
}
