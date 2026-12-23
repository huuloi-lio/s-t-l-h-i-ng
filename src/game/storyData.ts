import type { DialogueLine, KeywordGroup, QuizOption, SpeakerId } from './types';

export interface VoiceConfig {
  pitch: number;
  rate: number;
  volume: number;
}

export const SPEAKER_VOICE_CONFIG: Record<SpeakerId, VoiceConfig> = {
  caller: { pitch: 1.1, rate: 1.15, volume: 1.0 },
  coba: { pitch: 0.85, rate: 0.85, volume: 1.0 },
  my: { pitch: 1.05, rate: 1.0, volume: 1.0 },
  cohai: { pitch: 1.15, rate: 1.08, volume: 1.0 },
  player: { pitch: 1.0, rate: 1.02, volume: 0.95 },
  narrator: { pitch: 0.98, rate: 0.98, volume: 0.95 },
};

export const SPEAKER_META: Record<
  SpeakerId,
  { name: string; role: string; color: string; bgTint: string }
> = {
  caller: {
    name: 'Má',
    role: 'Cuộc gọi đến',
    color: '#b45309',
    bgTint: '#fef3c7',
  },
  player: {
    name: 'Bạn',
    role: 'Người dân địa phương',
    color: '#334155',
    bgTint: '#e2e8f0',
  },
  coba: {
    name: 'Cô Ba',
    role: 'Chủ căn nhà bị sạt lở',
    color: '#7c2d12',
    bgTint: '#ffedd5',
  },
  my: {
    name: 'Chuyên gia My',
    role: 'Kỹ sư địa chất thủy văn',
    color: '#0f766e',
    bgTint: '#ccfbf1',
  },
  cohai: {
    name: 'Cô Hai',
    role: 'Hàng xóm sát mé sông',
    color: '#9a3412',
    bgTint: '#fef2f2',
  },
  narrator: {
    name: 'Ghi chép',
    role: 'Mỹ Hội Đông, tháng 4/2017',
    color: '#475569',
    bgTint: '#f1f5f9',
  },
};

export const STAGE1_CALL_LINE: DialogueLine = {
  id: 'call_1',
  speaker: 'caller',
  speakerLabel: 'Má',
  text: 'Con ơi dậy mau! Ngoài mé sông nhà Cô Ba mới sạt lở, sập hết nửa căn xuống sông rồi, chạy ra coi phụ cổ đi con!',
  emotion: 'Gấp gáp',
};

export const STAGE2_COBA_LINES: DialogueLine[] = [
  {
    id: 'coba_1',
    speaker: 'coba',
    speakerLabel: 'Cô Ba',
    text: 'Trời ơi con ra đó hả… Nhà cô ở đây mấy chục năm nay, giờ tự dưng sụp mất hết phân nửa xuống sông Vàm Nao rồi con ơi.',
    emotion: 'Nghẹn ngào',
  },
  {
    id: 'coba_2',
    speaker: 'coba',
    speakerLabel: 'Cô Ba',
    text: 'Nghĩ lại mới thấy mấy bữa trước nền bếp đã nứt chân chim, cánh cửa gỗ tự nhiên kẹt cứng, mấy bụi chuối sau hè cứ nghiêng dần ra mé nước… Mà cô chủ quan, tưởng đất lún sơ sơ không sao.',
    emotion: 'Hối tiếc',
  },
  {
    id: 'coba_3',
    speaker: 'coba',
    speakerLabel: 'Cô Ba',
    text: 'Sáng nay cô đang lúi húi nấu nồi canh, bỗng nghe dưới nền kêu "răng rắc" ghê lắm, mặt đất rung lên rồi tuột ào xuống nước. Cô chỉ kịp bỏ chạy thoát thân, gom được có nhiêu đây đồ đạc…',
    emotion: 'Buồn bã',
  },
  {
    id: 'coba_4',
    speaker: 'player',
    speakerLabel: 'Bạn',
    text: 'Trời nắng ráo không bão lũ gì hết, sao đất lại sụp nhanh vậy ta? Cô cứ ngồi đây nghỉ đỡ, con chạy qua trạm khảo sát hỏi Chuyên gia My cho rõ nguyên nhân mới được!',
    emotion: 'Tò mò',
  },
];

export const STAGE3_MY_LINES: DialogueLine[] = [
  {
    id: 'my_1',
    speaker: 'my',
    speakerLabel: 'Chuyên gia My',
    text: 'Chào em! Em ra tìm hiểu vụ sạt lở nhà Cô Ba đúng không? Nhiều bà con cũng thắc mắc lắm: trời nắng ráo, không mưa bão mà sao đất lại sụp đột ngột như vậy.',
    emotion: 'Điềm tĩnh',
  },
  {
    id: 'my_2',
    speaker: 'my',
    speakerLabel: 'Chuyên gia My',
    text: 'Có 3 nguyên nhân cốt lõi ở khúc sông Vàm Nao này. Thứ nhất, đây là khúc sông cong nên dòng nước chảy xiết dồn vào bờ lõm, tạo thành hố xoáy rất sâu dưới đáy sông.',
    emotion: 'Rành mạch',
  },
  {
    id: 'my_3',
    speaker: 'my',
    speakerLabel: 'Chuyên gia My',
    text: 'Thứ hai, dòng chảy xoáy âm thầm khoét rỗng chân bờ đất yếu bên dưới tạo thành "hàm ếch". Nhìn trên mặt đất vẫn khô ráo bình thường, nhưng thực chất bên dưới đã rỗng chân đỡ từ lâu.',
    emotion: 'Nhấn mạnh',
  },
  {
    id: 'my_4',
    speaker: 'my',
    speakerLabel: 'Chuyên gia My',
    text: 'Thứ ba, khi phù sa thiếu hụt, mực nước lên xuống chênh lệch lớn cộng thêm tải trọng nhà cửa xây sát mép sông, mảng đất mất chân đỡ sẽ gãy trượt xuống hố xoáy chỉ trong tích tắc.',
    emotion: 'Rõ ràng',
  },
  {
    id: 'my_5',
    speaker: 'my',
    speakerLabel: 'Chuyên gia My',
    text: 'Em mở mô phỏng Mặt cắt 3D lòng sông ngay bên dưới để nhìn xuyên xuống đáy sông Vàm Nao. Thử kéo thanh trượt tăng tốc độ dòng chảy và độ sâu hố xoáy là thấy rõ liền!',
    emotion: 'Hướng dẫn',
  },
];

export const STAGE4_INTRO_LINE: DialogueLine = {
  id: 'cohai_intro',
  speaker: 'cohai',
  speakerLabel: 'Cô Hai',
  text: 'Ơi con ơi, ghé hàng rào cô hỏi chút xíu! Nhà cô cũng sát mé sông nè, sáng giờ nghe nhà Cô Ba sụp mà cô run tay quá trời…',
  emotion: 'Lo lắng',
};

export const Q1_PROMPT_TEXT =
  'Con mới đi hỏi chuyên gia về hả? Nói cô nghe coi, trời nắng chang chang không bão không lũ gì hết, tại sao nhà Cô Ba lại tự nhiên sụp xuống sông vậy con?';

export const Q1_KEYWORD_GROUPS: KeywordGroup[] = [
  {
    id: 'underwater',
    label: 'Cơ chế khoét rỗng dưới nước',
    hint: 'Ở tuốt dưới đáy sông có hố xoáy âm thầm khoét rỗng chân bờ thành hàm ếch.',
    keywords: [
      'ho xoay',
      'ham ech',
      'khoet rong',
      'xoi mon',
      'chan bo',
      'duoi day',
      'long song',
      'khoet sau',
      'xoay sau',
      'xoi lo',
      'an mon',
      'bi khoet',
      'sat ham ech',
      'rong chan',
    ],
  },
  {
    id: 'current',
    label: 'Dòng chảy & Địa hình khúc sông',
    hint: 'Khúc sông cong làm dòng chảy xiết dồn mạnh vào bờ, lại thêm mực nước lên xuống chênh lệch.',
    keywords: [
      'dong chay xiet',
      'chay xiet',
      'nuoc chay manh',
      'khuc cong',
      'khuc song cong',
      'bo lom',
      'cua song',
      'muc nuoc',
      'dong xoai',
      'dong xoay',
      'nuoc rut',
      'thuy trieu',
      'ap luc nuoc',
    ],
  },
  {
    id: 'soil',
    label: 'Nền đất yếu & Tác nhân bên trên',
    hint: 'Đất pha cát yếu, thiếu phù sa, khai thác cát hoặc tải trọng nhà xây quá sát bờ làm đất mất chân đỡ.',
    keywords: [
      'dat yeu',
      'thieu phu sa',
      'phu sa',
      'mat chan do',
      'tai trong',
      'xay sat bo',
      'sat me song',
      'sat bo',
      'khai thac cat',
      'cat',
      'dat pha cat',
      'mong nong',
      'nang qua',
      'nen dat yeu',
      'bo dat yeu',
      'dut gay',
      'tuot xuong',
    ],
  },
];

export const Q1_EXPERT_HINT =
  'Gợi ý từ Chuyên gia My: Con nhắc đủ 3 ý chính sẽ dễ hiểu nhất — (1) Dưới đáy sông có hố xoáy khoét rỗng chân bờ thành hàm ếch; (2) Khúc sông cong làm dòng chảy xiết, mực nước lên xuống chênh lệch; (3) Đất yếu, thiếu phù sa, cộng tải trọng nhà cửa sát bờ làm mất chân đỡ.';

export function stripVietnameseDiacritics(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateQ1Answer(rawAnswer: string): {
  matchedGroups: KeywordGroup[];
  missingGroups: KeywordGroup[];
  score: number;
  maxScore: number;
  passed: boolean;
} {
  const normalized = stripVietnameseDiacritics(rawAnswer);
  const matchedGroups: KeywordGroup[] = [];
  const missingGroups: KeywordGroup[] = [];

  for (const group of Q1_KEYWORD_GROUPS) {
    const matched = group.keywords.some((kw) => normalized.includes(kw));
    if (matched) {
      matchedGroups.push(group);
    } else {
      missingGroups.push(group);
    }
  }

  const maxScore = 30;
  let score = 0;
  if (matchedGroups.length >= 2) {
    score = 30;
  } else if (matchedGroups.length === 1) {
    score = 15;
  }

  return {
    matchedGroups,
    missingGroups,
    score,
    maxScore,
    passed: matchedGroups.length >= 2,
  };
}

export const Q2_QUESTION =
  'Vậy từ giờ cô phải để ý những dấu hiệu nào báo trước bờ sông sắp sạt lở hả con? (Chọn tất cả đáp án đúng)';

export const Q2_OPTIONS: QuizOption[] = [
  {
    id: 'crack',
    text: 'Nền đất, sàn bếp hoặc tường nhà xuất hiện vết nứt mới',
    correct: true,
  },
  {
    id: 'lean',
    text: 'Cây chuối, hàng rào hay cột điện ven bờ nghiêng dần ra sông',
    correct: true,
  },
  {
    id: 'door',
    text: 'Cửa gỗ, cửa sổ bỗng nhiên bị kẹt khó đóng mở',
    correct: true,
  },
  {
    id: 'vortex',
    text: 'Nước dưới bến xuất hiện xoáy lạ, đục ngầu hoặc sủi bọt bất thường',
    correct: true,
  },
  {
    id: 'sunny',
    text: 'Trời nắng đẹp, mặt sông lặng gió hoàn toàn',
    correct: false,
  },
  {
    id: 'dryleaf',
    text: 'Mùa khô có vài lá cây vàng rụng trên sân',
    correct: false,
  },
];

export const Q3_QUESTION =
  'Lỡ đang ở trong nhà mà nghe tiếng "răng rắc" dưới nền và mặt đất rung nhẹ thì việc đầu tiên cô phải làm là gì?';

export const Q3_OPTIONS: QuizOption[] = [
  {
    id: 'pack',
    text: 'Ráng gom hết tivi, tủ lạnh, bàn ghế nặng mang ra ngoài trước',
    correct: false,
  },
  {
    id: 'evacuate',
    text: 'Hô hoán cả nhà chạy ngay ra khỏi vùng nguy hiểm, bỏ lại tài sản nặng',
    correct: true,
  },
  {
    id: 'pour',
    text: 'Đổ nước và trám xi măng liền lên vết nứt cho nó dính lại',
    correct: false,
  },
  {
    id: 'wait',
    text: 'Ngồi yên chờ qua đêm coi sáng mai đất có lún thêm không',
    correct: false,
  },
];

export const Q4_QUESTION =
  'Về lâu dài, giải pháp bền vững nào giúp bà con giảm thiệt hại do sạt lở bờ sông?';

export const Q4_OPTIONS: QuizOption[] = [
  {
    id: 'heavy',
    text: 'Xây thêm tường gạch cao và nhà nặng ngay sát mép sông để đè đất lại',
    correct: false,
  },
  {
    id: 'sand',
    text: 'Cho ghe hút cát sát bờ cho dòng sông rộng thêm',
    correct: false,
  },
  {
    id: 'sustainable',
    text: 'Di dời khỏi hành lang cảnh báo, không xây dựng/chất tải sát mép sông, giữ cây xanh ven bờ, kè hộ chân và ngăn khai thác cát trái phép',
    correct: true,
  },
  {
    id: 'ignore',
    text: 'Chờ nào sụp hẳn rồi mới tính vì không thể phòng tránh được',
    correct: false,
  },
];

export const HISTORICAL_FACT = {
  title: 'Sự kiện sạt lở bờ sông Vàm Nao (tháng 4/2017)',
  location: 'Ấp Mỹ Hội, xã Mỹ Hội Đông, huyện Chợ Mới, tỉnh An Giang',
  summary:
    'Sáng ngày 22/4/2017, một đoạn bờ sông Vàm Nao dài khoảng 70m, ăn sâu vào đất liền gần 35m đã bất ngờ sụp trượt xuống dòng sông. Sự cố cuốn trôi 16 căn nhà và 2 kho hàng, buộc hàng chục hộ dân lân cận phải khẩn cấp di dời. Nguyên nhân chính được xác định do đoạn sông cong tạo hố xoáy sâu khoét rỗng chân bờ dạng hàm ếch kết hợp nền đất yếu. Nhờ phát hiện sớm vết nứt và sơ tán kịp thời, sự cố không gây thiệt hại về người.',
};

export const SAFETY_CHECKLIST = [
  'Thường xuyên quan sát vết nứt mới trên nền nhà, đường ven sông, tình trạng kẹt cửa và cây cối nghiêng ra mặt nước.',
  'Khi nghe tiếng rắc dưới nền, thấy đất rung hoặc mặt nước dưới bến sủi bọt/xoáy lạ: lập tức di dời người ra nơi an toàn, không quay lại lấy tài sản nặng.',
  'Tuân thủ hành lang cảnh báo sạt lở, không xây dựng nhà cửa hoặc chất tải nặng sát mép sông cong.',
  'Chung tay bảo vệ thảm thực vật giữ đất ven bờ và báo ngay cho chính quyền khi phát hiện khai thác cát trái phép.',
];
