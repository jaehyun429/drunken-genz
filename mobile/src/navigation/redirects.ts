// 화면이 다른 주소로 바꿔 보내는 판단 (ROUTING 6장). 판단 하나 = 함수 하나. P2 에서 진짜 데이터로 바꿀 자리

// 더 적어보기(write_more) 질문인지 → /question/[id] 대신 /question/[id]/answer (관련 경험이 없어서, ROUTING 4.5)
// TODO(P2): 지금은 뼈대 mock 규칙(id 가 'wm-' 로 시작). P2-T6 에서 question.type === 'write_more' 로 바꾼다
export function isWriteMoreQuestion(questionId: string): boolean {
  return questionId.startsWith('wm-');
}

// 내 프로필 id 인지 → /user/[id] 대신 /profile (ROUTING 4.6)
// TODO(P2): 지금은 가짜 세션의 userId 와 비교. P2-T3 에서 Supabase 세션의 user.id 로 바뀐다 (이 함수는 그대로, 넘기는 값만)
export function isMyUserId(userId: string, myUserId: string | null): boolean {
  return myUserId !== null && userId === myUserId;
}
