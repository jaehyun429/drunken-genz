// 공개 기본값 선택지 (SET-02). null = 기록마다 묻기(기본). 저장 완료 화면(record/savedVisibility)이 같은 값을 읽는다
import type { Visibility } from '@/models';

export type PublishDefaultOption = { value: Visibility | null; label: string; sub: string; locked: boolean };

export const PUBLISH_DEFAULT_OPTIONS: readonly PublishDefaultOption[] = [
  { value: null, label: '기록마다 묻기', sub: '저장할 때마다 골라요', locked: false },
  { value: 'private', label: '나만 보기', sub: '다른 사람에게 보이지 않아요', locked: false },
  { value: 'anonymous', label: '익명 공개', sub: '탐색에 작성자 정보 없이 보여요', locked: false },
  // 학교 인증 전이라 못 고름 (POL-19) — 인증이 생기면 locked 를 프로필의 schoolVerified 로
  { value: 'profile', label: '프로필 공개', sub: '탐색과 내 프로필에 보여요 · 학교 인증 후에 쓸 수 있어요', locked: true },
];
