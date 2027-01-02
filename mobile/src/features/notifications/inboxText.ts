// 알림함 한 줄 문구 (N4). 서버 server/app/notifications/text.py body() 와 같은 글 — 알림함 문구는 앱이 type·count·payload 로 만든다 (서버 주석)
// 서버 문구가 바뀌면 같이 고친다. 상대 닉네임은 어디에도 넣지 않음 (익명)
import type { InboxItem } from '@/models';

const DELETED_AS: Record<string, string> = {
  '부적절하거나 불쾌한 내용': '부적절하거나 불쾌한 내용으로',
  '연락처·개인정보 요구': '연락처·개인정보 요구로',
  '홍보·광고': '홍보·광고로',
};
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export function inboxText(n: Pick<InboxItem, 'type' | 'count' | 'payload' | 'activityName'>): string {
  const name = (n.activityName ?? '').trim();
  const p = n.payload;
  switch (n.type) {
    case 'new_question':
      return name ? `「${name}」에 질문이 왔어요` : '내 경험에 질문이 왔어요';
    case 'answer':
      return '남긴 질문에 답변이 달렸어요';
    case 'related_found':
      return `담은 질문에 맞는 경험이 ${n.count}개 생겼어요`;
    case 'helpful':
      return '누군가 내 경험이 도움이 됐다고 남겼어요';
    case 'saved':
      // 01/01 기획 23장 문구. 서버 text.py 는 아직 '오늘 N명이 내 경험을 담았어요' (팀_질문 R-09) — 이 알림을 만드는 코드도 아직 없음
      return `오늘 ${n.count}명에게 내 경험이 도움이 됐어요`;
    case 'reminder':
      return name ? `「${name}」 이번 주 기록을 남겨볼까요?` : '이번 주 기록을 남겨볼까요?';
    case 'draft':
      return '쓰다 만 기록이 있어요';
    case 'report_received':
      return '신고를 접수했어요. 검토하고 결과를 알려드릴게요';
    case 'report_deleted':
      return '신고한 글을 삭제했어요';
    case 'content_deleted': {
      const why = DELETED_AS[str(p.reason)];
      return why ? `${why} 확인되어 글이 삭제됐어요` : '신고 검토 결과 글이 삭제됐어요';
    }
    case 'report_restored':
      return '검토 결과 문제가 없어 글이 다시 보여요';
    case 'write_restricted': {
      const t = Date.parse(str(p.until));
      if (Number.isNaN(t)) return '당분간 질문과 답변을 남길 수 없어요';
      const d = new Date(t + KST_OFFSET_MS);
      return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일까지 질문과 답변을 남길 수 없어요`;
    }
    case 'restriction_lifted':
      return '이제 다시 질문하고 답변할 수 있어요';
    case 'activity_new': {
      const a = str(p.activity_name);
      return a ? `담아둔 「${a}」에 새 경험이 ${n.count}개 올라왔어요` : `담아둔 활동에 새 경험이 ${n.count}개 올라왔어요`;
    }
    default:
      return '새 알림이 있어요';
  }
}

// "방금 / 5분 전 / 3시간 전 / 2일 전" (30일 보관이라 그 이상은 없음)
export function timeAgo(iso: string, now = Date.now()): string {
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (Number.isNaN(min) || min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / (60 * 24))}일 전`;
}
