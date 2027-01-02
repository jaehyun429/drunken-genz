// 계정 삭제 — 서버 API 가 없어서 지금은 삭제를 요청하는 웹 페이지로 보낸다 (구글 플레이가 인정하는 방식, 출시_일정.md [5])
// TODO(소윤·재현): 삭제 API 가 생기면 real/account.ts 를 만들어 deleteAccount 가 { kind: 'deleted' } 를 주게 바꾸고 이 파일은 지움 (B-28). 화면은 그대로
import { hasLink, LINKS } from '@/constants/links';

import type { AccountRepo } from '../repositories';

export function createWebAccountRepo(url: string = LINKS.accountDeletion): AccountRepo {
  return {
    canDelete: hasLink(url),
    opensWeb: true,
    deleteAccount: async () => ({ kind: 'web', url }),
  };
}
