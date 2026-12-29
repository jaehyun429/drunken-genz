// mock 저장소 설정 한 곳 (ROADMAP P2-T11)

// 응답 지연 (로딩 화면이 보이게). 테스트는 setMockDelay(0)
const DEFAULT_DELAY_MS = 300;
let delayMs = DEFAULT_DELAY_MS;

export function setMockDelay(ms: number) {
  delayMs = ms;
}

export function mockDelay(): Promise<void> {
  return delayMs > 0 ? new Promise((resolve) => setTimeout(resolve, delayMs)) : Promise.resolve();
}

// 규칙 에러를 흉내 내는 특별한 id. 화면 확인할 때 이 id 로 들어가면 그 에러가 난다
// (보통 id 는 screens.ts MOCK_ID 와 같음: card-1·exp-1·q-1·qa-1·user-2·wm-1)
export const MOCK_SPECIAL_ID = {
  // 질문 받기 꺼진 흐린 카드 → POST /qa 403 FORBIDDEN
  questionsOffCard: 'card-2',
  // 관련 경험 0개 → "새 경험 생기면 알려드릴까요?" (notify_on_related)
  relatedEmptyQuestion: 'q-empty',
  // mock 질문 목록(src/api/mock/questions.ts)에서 이 글자로 끝나는 질문(상상해보기)도 관련 경험 0개
  relatedEmptySuffix: '-4',
  // 정리 확인 실패 → 503 AI_UNAVAILABLE
  summarizeFailExperience: 'exp-ai-fail',
  // 공개 확정이 처음 한 번 409 PUBLISH_PREVIEW_STALE (새 미리보기로 다시 확정하면 통과)
  staleExperience: 'exp-stale',
  // 남의 프로필 차단 관계 → 404 NOT_FOUND
  blockedUser: 'user-blocked',
  // 공식 활동 검색에 이 글자가 있으면 NETWORK (REC-01a-③ 실패 화면 확인용)
  activitySearchFail: '실패',
  // 내 카드의 질문 (카드 주인이 답할 수 있는 것)
  myCardQa: 'qa-3',
  // 글 삭제 안내가 있는 신고 (QA-05a)
  deletedReport: 'report-deleted-1',
} as const;

// 보관소 상태 흉내 (P2-T4): 가짜 세션 stub 의 버튼이 바꾼다. 'empty' = 빈 목록, 'network' = 목록·상세·저장이 NETWORK 에러
// 'conflictOnce' = 다음 수정 한 번이 VERSION_CONFLICT (다른 기기에서 먼저 고친 것처럼, P2-T5a)
export type ArchiveScenario = 'normal' | 'empty' | 'network' | 'conflictOnce';
let archiveScenario: ArchiveScenario = 'normal';
export function setMockArchiveScenario(s: ArchiveScenario) {
  archiveScenario = s;
}
export function mockArchiveScenario(): ArchiveScenario {
  return archiveScenario;
}

// 글쓰기 제한 흉내 (QA·4.1.6). 켜면 질문·답변 쓰기가 403 WRITE_RESTRICTED
let writeRestrictedUntil: string | null = null;
export function setMockWriteRestricted(until: string | null) {
  writeRestrictedUntil = until;
}
export function mockWriteRestrictedUntil(): string | null {
  return writeRestrictedUntil;
}
