// 서버 응답 → 앱 모델 (P2-T1). 예시는 __fixtures__/server.ts
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { pickEnum } from '@/models';

import * as fx from './__fixtures__/server';
import {
  toDeletedReport,
  toQaCurious,
  toReportBody,
  toReportResult,
  toActivitySearch,
  toAnalysis,
  toCriteria,
  toBatchStarted,
  toCard,
  toCardDetail,
  toCardPage,
  toPiiCheck,
  toPublishConfirm,
  toPublishPreview,
  toPublishStatus,
  toRelatedPage,
  toSavedQuestion,
  toSearchResult,
} from './mappers';

describe('카드', () => {
  it('보통 카드: camelCase + 기간·공식 활동 묶음', () => {
    expect(toCard(fx.cardPlain)).toEqual({
      id: 'card-1',
      activityName: '대학 축제 운영',
      genre: '행사 운영',
      role: '부스 운영 담당',
      didChips: ['부스 운영', '일정 관리'],
      oneLiner: '사람이 몰릴 때 동선을 바꿨더니 줄이 줄었다',
      official: { name: '대학 축제 운영', verified: true, org: '수원대학교', period: 13 },
      publishedAt: '2026-12-01T09:00:00Z',
      acceptQuestions: true,
      qaCount: 2,
      isMine: false,
      period: { start: '2026-03', end: '2026-06', hidden: false },
      blurred: false,
    });
  });

  it('흐린 카드: 기간 숨김·학교명 null 그대로', () => {
    const card = toCard(fx.cardBlurred);
    expect(card.period).toEqual({ start: null, end: null, hidden: true });
    expect(card.official).toEqual({ name: '예비창업패키지', verified: true, org: null, period: null });
    expect(card.blurred).toBe(true);
    expect(card.oneLiner).toBeNull();
  });

  it('공식 활동 없는 내 카드', () => {
    const card = toCard(fx.cardMine);
    expect(card.official).toBeNull();
    expect(card.isMine).toBe(true);
  });

  it('목록·관련 경험은 nextCursor', () => {
    expect(toCardPage(fx.cardList).nextCursor).toBe('cursor-2');
    const related = toRelatedPage(fx.relatedOut);
    expect(related.items[1]).toMatchObject({ card: { id: 'card-2' }, reason: null });
    expect(related.nextCursor).toBeNull();
  });

  it('카드 상세: Q&A·도움 이유·내 반응', () => {
    const detail = toCardDetail(fx.cardDetail);
    expect(detail.qa.map((q) => q.status)).toEqual(['answered', 'waiting']);
    expect(detail.qa[0].helpfulReasons).toEqual([{ chip: '기준이 생겼어요', text: null }]);
    expect(detail.myReaction).toEqual({ chip: '나도 그랬어', note: null });
    expect(detail.body.situationNotes['갑자기 사람이 몰림']).toBe('점심시간에 줄이 50m');
  });

  it('반응 안 남겼으면 myReaction null', () => {
    expect(toCardDetail({ ...fx.cardDetail, my_reaction: null }).myReaction).toBeNull();
  });
});

describe('모르는 enum 값 → unknown (응답 호환 규칙)', () => {
  // 모르는 값이면 __DEV__ 경고. 테스트에선 경고 내용만 확인하고 출력은 막는다
  let warn: ReturnType<typeof jest.spyOn>;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  it('pickEnum: 아는 값은 그대로, 모르는 값은 unknown + 칸 이름 경고', () => {
    expect(pickEnum('answered', ['waiting', 'answered'] as const, 'T.status')).toBe('answered');
    expect(warn).not.toHaveBeenCalled();
    expect(pickEnum('hidden', ['waiting', 'answered'] as const, 'T.status')).toBe('unknown');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('T.status = "hidden"'));
    expect(pickEnum(undefined, ['waiting'] as const, 'T.status')).toBe('unknown');
  });

  it('Q&A status·질문 type·공개 범위', () => {
    const qa = { ...fx.cardDetail.qa[0], status: 'hidden' } as unknown as (typeof fx.cardDetail.qa)[number];
    expect(toCardDetail({ ...fx.cardDetail, qa: [qa] }).qa[0].status).toBe('unknown');
    expect(toSavedQuestion({ ...fx.savedQuestion, type: 'brand_new' }).type).toBe('unknown');
    expect(toPublishStatus({ ...fx.publishStatus, visibility: 'friends' as never }).visibility).toBe('unknown');
  });
});

describe('카드 반응 (EXP-02-⑥)', () => {
  it('내 카드면 도움이 됐어요 수, 남의 카드면 null', () => {
    expect(toCardDetail({ ...fx.cardDetail, helpful_reactions: 3 }).helpfulReactions).toBe(3);
    expect(toCardDetail({ ...fx.cardDetail, helpful_reactions: null }).helpfulReactions).toBeNull();
  });
});

describe('질문·분석', () => {
  it('분석: 패턴·근거·담은 질문', () => {
    const a = toAnalysis(fx.analysisOut);
    expect(a.patterns[0].evidence[0]).toEqual({ experienceId: 'exp-1', activityName: '동아리 홍보', logId: null, logDate: null });
    expect(a.patterns[0].feedback).toBeNull();
    expect(a.savedQuestions[0].type).toBe('try_next');
    expect(toAnalysis(fx.analysisLocked).locked).toBe(true);
  });

  it('분석: 선택 기준 문장 (12/28 #54·#58)', () => {
    const c = toAnalysis(fx.analysisOut).criteria;
    expect(c).toMatchObject({ retryLeft: 3, feedback: null, editedPrivate: null, reask: false });
    expect(c.private).toMatch(/요\.$/);
    expect(toCriteria({ ...fx.analysisOut.criteria, feedback: 'maybe' as never }).feedback).toBe('unknown');
    // 옛 서버 응답(기본값 칸이 없음)도 받음
    expect(toCriteria({ private: null, public: null } as never)).toMatchObject({ retryLeft: 0, reask: false, feedback: null });
  });

  it('다시 만들기 → 준비 중', () => {
    expect(toBatchStarted(fx.batchStarted)).toEqual({ batchId: 'batch-1', status: 'pending', generation: 2, note: null });
  });
});

describe('소윤 API (손으로 쓴 타입)', () => {
  it('공식 활동 검색', () => {
    expect(toActivitySearch(fx.activitySearch)[1]).toEqual({
      id: 'act-2',
      name: '예비창업패키지',
      organizer: '창업진흥원',
      recordCount: null,
      genre: '경영·마케팅',
      type: '대외활동',
      hasOrgs: false,
    });
  });

  it('공개 미리보기: 카드 + 가림 제안 + 연락처 경고 (chip 없으면 null)', () => {
    const p = toPublishPreview(fx.publishPreview);
    expect(p.card.id).toBe('exp-1');
    expect(p.maskSuggestions[0].suggested).toBeNull();
    expect(p.piiWarnings).toEqual([
      { field: 'one_liner', chip: null, pattern: 'email' },
      { field: 'did_notes', chip: '포스터 제작', pattern: 'phone' },
    ]);
    expect(p.previewHash).toBe('hash-1');
  });

  it('공개 확정·상태·연락처', () => {
    expect(toPublishConfirm(fx.publishConfirm)).toMatchObject({ visibility: 'anonymous', masked: ['official_period'] });
    expect(toPublishStatus(fx.publishStatus).changedSincePublish).toBe(true);
    expect(toPiiCheck(fx.piiCheck)).toEqual({ found: [{ type: 'phone', span: [6, 19] }], cleaned: '연락 주세요' });
  });
});

describe('찾아보기 검색 (손으로 쓴 타입)', () => {
  it('세 묶음 + 걸린 곳', () => {
    const r = toSearchResult(fx.searchAll);
    expect(r.activities?.items[0].experienceCount).toBeNull();
    expect(r.content?.items[0].card.id).toBe('card-2');
    expect(r.content?.total).toBe(5);
    expect(r.qa?.items[0].matches[0]).toEqual({ field: 'question', key: null, text: '예비 창업자랑 같이 했나요?', start: 0, end: 5 });
  });

  it('한 묶음만 고르면 나머지는 null', () => {
    const r = toSearchResult({ ...fx.searchAll, activities: null, qa: null });
    expect(r.activities).toBeNull();
    expect(r.qa).toBeNull();
    expect(r.content).not.toBeNull();
  });
});

describe('Q&A·신고 (12/29 Q1)', () => {
  it('신고 입력 → 서버 body (qa_question/qa_answer → question/answer, 빈 note 는 null)', () => {
    expect(toReportBody({ targetType: 'qa_answer', targetId: 'q1', reason: '홍보·광고', note: '  ', block: true })).toEqual({ qa_id: 'q1', target: 'answer', reason: '홍보·광고', note: null, block: true });
    expect(toReportBody({ targetType: 'qa_question', targetId: 'q1', reason: '기타', note: ' 광고 ', block: false }).note).toBe('광고');
    expect(toReportResult({ qa_id: 'q1', target: 'question', blocked: false })).toEqual({ targetId: 'q1', targetType: 'qa_question', blocked: false });
  });

  it('글 삭제 안내 · 나도 궁금해요', () => {
    expect(toDeletedReport(fx.deletedReport)).toEqual({ reportId: 'report-deleted-1', targetType: 'qa_question', content: fx.deletedReport.content, reason: '홍보·광고', strikes: 1, restrictedUntil: null });
    expect(toQaCurious({ qa_id: 'q1', curious_count: 3, i_curious: true })).toEqual({ qaId: 'q1', curiousCount: 3, iCurious: true });
  });
});
