// 알림 설정 화면의 분류 목록 (N3). 분류·이름은 안드로이드 채널 한 곳(navigation/androidChannels.ts)에서 — 서버 NOTIFICATION_CATEGORIES 와 테스트로 맞춤
import { ANDROID_CHANNELS, DEFAULT_CHANNEL_ID } from '@/navigation/androidChannels';

// 설정에 안 보이는 분류: 기타(서버 분류 아님), 증빙(MVP 나중 — 서버도 아직 안 만듦)
const HIDDEN = new Set([DEFAULT_CHANNEL_ID, 'verification']);

// 분류별 도움말 (시안 NOTI-02). 시각은 서버와 같음: 추천 오전 9시(RELATED_NOTIFY_HOUR) · 닿은 곳 저녁 6시(PUSH_FIXED_HOUR)
const HELP: Record<string, string> = {
  qa: '내 카드의 새 질문, 내 질문의 답변',
  recommend: '담은 질문에 맞는 경험 · 오전 9시',
  reach: '도움이 됐어요 · 저녁 6시',
  reminder: '활동마다 요일과 시간을 정해요',
  draft: '쓰다 만 기록',
  moderation: '꺼도 알림함에는 항상 남아요',
};

export type SettingCategory = { key: string; label: string; help: string };

export const SETTING_CATEGORIES: readonly SettingCategory[] = ANDROID_CHANNELS.filter((c) => !HIDDEN.has(c.id)).map((c) => ({
  key: c.id,
  label: c.name,
  help: HELP[c.id] ?? '',
}));

// 서버 규칙: false 만 끔, 없는 키는 켬
export const isTypeOn = (types: Record<string, boolean>, key: string) => types[key] !== false;
