// 남의 프로필 GET /profiles/{id} (소윤, 서버 미구현 → mock). 손으로 쓴 타입 src/api/manual-types.ts
// 내 프로필은 Supabase profile 테이블 직접 (MyProfile, 변환 src/api/dbMappers.ts)
import type { Card } from './card';

// 서버가 비공개 항목은 키 자체를 빼고, 미입력은 null (CLAUDE.md 7장) → 화면이 "비공개"와 "미입력"을 다르게 그린다
export type ProfileField<T> = { kind: 'hidden' } | { kind: 'empty' } | { kind: 'value'; value: T };

export type PublicProfile = {
  nickname: string;
  school: ProfileField<string>; // "서울 소재 대학"처럼 넓힌 값
  major: ProfileField<string>;
  grade: ProfileField<string>; // TODO(소윤): 명세 예시가 null 뿐이라 글자/숫자 미정
  // visibility = 'profile' 인 카드만
  cards: Card[];
  qaVisible: boolean;
};

// 내 프로필 (profile 테이블, 본인 행). 행이 없으면 온보딩 (ROUTING 6장 가드)
export type MyProfile = {
  userId: string;
  nickname: string;
  school: string | null;
  majorField: string | null;
  grade: string | null;
  bio: string | null;
  schoolVerified: boolean; // 프로필 공개는 인증이 있어야 (CLAUDE.md 4장)
  show: { school: boolean; major: boolean; grade: boolean; bio: boolean; qa: boolean };
  updatedAt: string;
};

// 내 프로필 고치기 (N5). 바꾼 칸만. 글은 빈 값이면 null 로 저장
export type MyProfilePatch = Partial<{
  nickname: string;
  school: string | null;
  majorField: string | null;
  grade: string | null;
  bio: string | null;
  show: Partial<MyProfile['show']>;
}>;
