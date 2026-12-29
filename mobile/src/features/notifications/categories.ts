// 알림 설정 화면의 분류 목록 (N3). 분류·이름은 안드로이드 채널 한 곳(navigation/androidChannels.ts)에서 — 서버 NOTIFICATION_CATEGORIES 와 테스트로 맞춤
import { ANDROID_CHANNELS, DEFAULT_CHANNEL_ID } from '@/navigation/androidChannels';

// 설정에 안 보이는 분류: 기타(서버 분류 아님), 증빙(MVP 나중 — 서버도 아직 안 만듦)
const HIDDEN = new Set([DEFAULT_CHANNEL_ID, 'verification']);

// 분류별 도움말. TODO(기획): 문구
const HELP: Record<string, string> = {
  qa: '내 카드에 새 질문, 내 질문에 답변',
  recommend: '담은 질문에 관련 경험, 담은 활동에 새 경험',
  reach: '내 경험이 담기거나 도움이 됐을 때 (저녁 6시에 모아서)',
  reminder: '활동마다 고른 요일·시간 (활동별 설정은 그대로 남아요)',
  draft: '쓰다 만 기록이 있으면 2일 뒤 (폰에서만)',
  moderation: '신고 처리·이용 제한 — 꺼도 알림함에는 남아요',
};

export type SettingCategory = { key: string; label: string; help: string };

export const SETTING_CATEGORIES: readonly SettingCategory[] = ANDROID_CHANNELS.filter((c) => !HIDDEN.has(c.id)).map((c) => ({
  key: c.id,
  label: c.name,
  help: HELP[c.id] ?? '',
}));

// 서버 규칙: false 만 끔, 없는 키는 켬
export const isTypeOn = (types: Record<string, boolean>, key: string) => types[key] !== false;
