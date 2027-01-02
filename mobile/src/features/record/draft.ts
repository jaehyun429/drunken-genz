// 기록 draft 의 모양과 순수 함수 (ROUTING 4.3, CLAUDE.md 6장). 스토어·화면과 떨어뜨려 테스트하기 쉽게
import { DRAFT_KEEP_DAYS } from '@/constants/limits';

// 기록 단계 = /record/{step} (ROUTING 원칙 7: 순서가 아니라 의미로)
export const RECORD_STEPS = ['activity', 'genre', 'role', 'did', 'conditions', 'feelings', 'one-liner'] as const;
export type RecordStep = (typeof RECORD_STEPS)[number];

export type Draft = {
  // 단계별 입력값. 실제 칸 타입은 P2-T1 models.ts 에서 정한다 (지금은 뼈대라 느슨하게)
  fields: Record<string, unknown>;
  // 마지막으로 연 단계. 이어쓰기 때 여기로
  lastStep: RecordStep;
  // 마지막으로 고친 시각 (ms). 보관 기간 계산에 씀
  savedAt: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

// 보관 기간이 지났는지. now 를 받아서 시각에 의존하지 않게
export function isDraftExpired(draft: Pick<Draft, 'savedAt'>, now: number): boolean {
  return now - draft.savedAt > DRAFT_KEEP_DAYS * DAY_MS;
}

// 이어쓸 만한 내용이 있는지. 단계만 열고 아무것도 안 쓴 draft 는 이어쓰기·닫기 확인을 띄우지 않는다
export function hasContent(draft: Draft | null | undefined): draft is Draft {
  return !!draft && Object.keys(draft.fields).length > 0;
}

export function isRecordStep(value: string): value is RecordStep {
  return (RECORD_STEPS as readonly string[]).includes(value);
}
