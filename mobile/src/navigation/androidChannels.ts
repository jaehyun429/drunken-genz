// 안드로이드 알림 채널 7개(서버 분류) + 기타 1개 (ROADMAP P1-T7b). 사용자가 폰 설정에서 채널마다 켜고 끌 수 있다
// id 는 서버 분류 이름과 같다 (server/app/constants.py NOTIFICATION_CATEGORIES, main #40). 서버가 푸시에 channelId 를 실으면
// (PUSH_ANDROID_CHANNELS) 이 채널로 들어온다 — 폰에 없는 채널로 보내면 알림이 안 뜨므로 앱이 먼저 만들어야 한다
// 알림 종류 → 채널 매핑은 이 파일 한 곳에만
import { AndroidImportance, getPermissionsAsync, requestPermissionsAsync, setNotificationChannelAsync } from 'expo-notifications';
import { Platform } from 'react-native';

// 서버(PR #40) 가 분류에 없는 type 에 싣는 channelId 와 같아야 한다
export const DEFAULT_CHANNEL_ID = 'default';

type Channel = { id: string; name: string; importance: AndroidImportance; types: readonly string[] };

// 이름은 알림 설정 시안(NOTI-02, 01/02) 기준이고 설정 화면도 이 이름을 그대로 쓴다. TODO(재현): 이름·중요도 확인 (팀_질문 R-01)
// 중요도는 질문/답변·리마인드만 HIGH(소리 + 화면 위 배너), 나머지 DEFAULT.
// ⚠ 베타 빌드 전에 확정 — 한 번 생긴 채널의 중요도·id 는 앱이 못 바꾼다 (이름은 바꿀 수 있음, 출시_준비도)
// 주의: 안드로이드는 채널을 만든 뒤 앱이 중요도를 바꿀 수 없다 (사용자만 바꿈). 바꾸려면 id 를 새로 만들어야 한다
export const ANDROID_CHANNELS: readonly Channel[] = [
  { id: 'qa', name: '질문/답변', importance: AndroidImportance.HIGH, types: ['new_question', 'answer'] },
  { id: 'recommend', name: '추천 경험', importance: AndroidImportance.DEFAULT, types: ['related_found', 'activity_new'] },
  { id: 'reach', name: '내 경험이 닿은 곳', importance: AndroidImportance.DEFAULT, types: ['helpful', 'saved'] },
  { id: 'reminder', name: '진행 중 활동 리마인드', importance: AndroidImportance.HIGH, types: ['reminder'] },
  { id: 'draft', name: '미뤄둔 경험', importance: AndroidImportance.DEFAULT, types: ['draft'] },
  { id: 'verification', name: '증빙', importance: AndroidImportance.DEFAULT, types: ['verification'] },
  // 신고·이용 제한 (서버 12/27 추가 분류). 푸시만 끌 수 있고 알림함엔 늘 남음 (서버 constants.py)
  {
    id: 'moderation',
    name: '신고·이용 제한',
    importance: AndroidImportance.DEFAULT,
    types: ['report_received', 'report_deleted', 'content_deleted', 'report_restored', 'write_restricted', 'restriction_lifted'],
  },
  // 모르는 종류 (12/26): 서버는 분류에 없는 type 에 channelId 'default' 를 싣는다 (PR #40 service.py).
  // 폰에 이 채널이 없으면 안드로이드가 알림을 안 띄우므로 앱이 만들어 둔다. 커피챗 등 나중 종류도 일단 여기로
  { id: DEFAULT_CHANNEL_ID, name: '기타', importance: AndroidImportance.DEFAULT, types: [] },
];

// 알림 종류의 채널 id. 모르는 종류는 'default'(기타) — 서버와 같은 규칙
export function channelForType(type: string | undefined): string {
  return ANDROID_CHANNELS.find((c) => type !== undefined && c.types.includes(type))?.id ?? DEFAULT_CHANNEL_ID;
}

// 채널 만들기 (이미 있으면 이름만 갱신되고 중요도는 그대로).
// 주의: 안드로이드 13+ 는 앱이 채널을 처음 만드는 순간 시스템이 알림 권한을 묻는다.
// 그래서 앱 시작 때는 이미 허용된 경우에만 만들고(createChannelsIfAllowed), 아니면 권한을 실제로 요청할 때 만든다
// (requestNotificationPermission) — CLAUDE.md 11장: 앱 켜자마자 묻지 않음
async function createChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Promise.all(
    ANDROID_CHANNELS.map((c) => setNotificationChannelAsync(c.id, { name: c.name, importance: c.importance })),
  );
}

// 앱 시작 때: 권한이 이미 있으면 채널을 맞춘다. 없으면 아무것도 안 함 (권한 창이 뜨지 않게)
export async function createChannelsIfAllowed(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const { granted } = await getPermissionsAsync();
  if (granted) await createChannels();
}

// 알림 권한을 실제로 물을 때 (지금은 개발용 가짜 알림 버튼, P2 에서는 첫 기록 저장 직후 — CLAUDE.md 11장).
// 안드로이드는 채널을 먼저 만들어야 권한 창이 뜨고, 허용 뒤 알림이 맞는 채널로 간다
export async function requestNotificationPermission(): Promise<boolean> {
  await createChannels();
  const { granted } = await requestPermissionsAsync();
  return granted;
}
