// 앱 밖 웹 페이지 주소 한 곳 (약관·개인정보 처리방침·계정 삭제 요청). 주소가 오면 여기만 채운다
// TODO(기획): 주소 3개 (팀_질문 J-01). https:// 로 시작하는 주소가 아니면 그 버튼은 안 보인다
// ⚠ 비공개 테스트에 올리기 전에 셋 다 있어야 함 (출시_일정.md ④)
export const LINKS: Record<'terms' | 'privacy' | 'accountDeletion', string> = {
  terms: '',
  privacy: '',
  accountDeletion: '',
};

export const hasLink = (url: string): boolean => /^https:\/\/\S+$/.test(url);

/** 약관·처리방침 중 주소가 있는 것만 (설정·가입 화면이 같이 씀) */
export const policyLinks = (links: typeof LINKS = LINKS): { label: string; url: string }[] =>
  [
    { label: '이용약관', url: links.terms },
    { label: '개인정보 처리방침', url: links.privacy },
  ].filter((l) => hasLink(l.url));
