// 내 profile 행 만들기 (PRF-⑨, P2-T3b). 앱이 Supabase 에 직접 insert (명세 1.7). 세션(session.tsx)이 부른다
// DB 호출은 인자로 받는다 — 23505 를 어떻게 나누는지 테스트할 수 있게 (profile.test.ts)
import { AppError, fromDbError, type DbErrorLike } from '../AppError';

export type ProfileWrites = {
  // profile insert({ nickname }). user_id 는 DB 기본값 auth.uid()
  insert: (nickname: string) => PromiseLike<{ error: DbErrorLike | null }>;
  // 내 행이 있는지 다시 읽기
  exists: () => Promise<boolean>;
};

// 성공이면 그냥 끝, 실패면 AppError 를 던진다
//   23505 profile_nickname_unique → NICKNAME_TAKEN (남이 쓰는 닉네임 — 저장 안 됨. 절대 성공으로 넘기지 않음)
//   23505 그 밖(profile_pkey 등)   → 내 행이 이미 있음 → 성공으로 보고 다시 읽어 확인
//   23514 profile_nickname_length·_check / _no_contact → VALIDATION_FAILED + details.reason
export async function createMyProfile(db: ProfileWrites, nickname: string): Promise<void> {
  const { error } = await db.insert(nickname);
  if (error) {
    const appError = fromDbError(error);
    if (appError.code !== 'DUPLICATE') throw appError;
  }
  if (!(await db.exists())) throw new AppError('UNKNOWN', '저장했는데 profile 을 다시 못 읽음');
}
