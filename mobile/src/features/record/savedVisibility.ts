// 저장 완료의 공개 범위 고르기 (결정표 8-2, B-13). 순수 함수 — savedVisibility.test.ts
// 여기서는 고르기만 한다. 실제 공개는 공개 미리보기에서 확정해야 됨 (CLAUDE.md 8장 "미리보기 → 확정")
import type { Visibility } from '@/models';

export type SavedVisibilityState = {
  visibility: Visibility;
  // "앞으로 쓰는 모든 글에 같은 공개 범위"
  sameForAll: boolean;
};

// 이 화면에서 만진 값이 있으면 그것, 없으면 저장된 기본 범위, 그것도 없으면 나만 보기
// 프로필 공개는 학교 인증 전이라 못 고름 → 저장된 값이 프로필이어도 나만 보기로
export function savedVisibility(touched: Partial<SavedVisibilityState>, saved: Visibility | null | undefined): SavedVisibilityState {
  const base: Visibility = saved === 'anonymous' ? 'anonymous' : 'private';
  return { visibility: touched.visibility ?? base, sameForAll: touched.sameForAll ?? !!saved };
}

// 저장할 기본 범위. 체크를 끄면 지움(null)
export const defaultToSave = (s: SavedVisibilityState): Visibility | null => (s.sameForAll ? s.visibility : null);
