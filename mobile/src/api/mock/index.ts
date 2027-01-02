// mock 저장소 (ROADMAP P2-T11). __fixtures__ 응답을 mappers 에 통과시켜 돌려준다 → real 로 바꿔도 모델이 같다
// 쓰기는 이 객체의 메모리에만 (새로고침하면 사라짐). 규칙 에러도 흉내 낸다 (config.ts MOCK_SPECIAL_ID)
import {
  ANALYSIS_CRITERIA_RETRY_PER_DAY,
  ACTIVITY_SEARCH_MAX,
  ACTIVITY_SEARCH_MIN_CHARS,
  QA_DAILY_MAX,
  QA_ANSWER_MAX,
  QA_ANSWER_MIN,
  QA_PER_CARD_MAX,
  QA_QUESTION_MAX,
  QA_QUESTION_MIN,
  QUESTION_REGEN_PER_WINDOW,
  QUESTION_REGEN_WINDOW_HOURS,
} from '@/constants/limits';
import { HELPFUL_CHIPS, HELPFUL_OTHER, REACTION_HELPFUL, REPORT_OTHER, REPORT_REASONS } from '@/constants/choices';
import { REPORT_TARGET_TYPES } from '@/models';
import type { components } from '@server-api';

import { AppError } from '../AppError';
import * as fx from '../__fixtures__/server';
import { confirmedPublicText, toAnalysisPreview } from '../dbMappers';
import {
  toActivitySearch,
  toGenreActivities,
  toActivityPage,
  toActivitySave,
  toSavedActivities,
  toAnalysis,
  toCriteria,
  toAnswerResult,
  toCardDetail,
  toCardQa,
  toDeletedReport,
  toQaCurious,
  toReportResult,
  toCardPage,
  toFeedbackPattern,
  toFlowSummary,
  toPiiCheck,
  toPublicProfile,
  toPublishConfirm,
  toPublishPreview,
  toPublishSettings,
  toPublishStatus,
  toReaction,
  toRelatedPage,
  toSearchResult,
  toSummarize,
  toUnpublish,
} from '../mappers';
import type { Repos } from '../repositories';

import { createMockArchiveRepo } from './archive';
import { createMockCardHelp } from './cardHelp';
import { createMockHomeRepo } from './home';
import { createMockInboxRepo } from './inbox';
import { createMockLogRepo } from './logs';
import { createMockMyProfileRepo } from './myProfile';
import { createMockNotificationSettingsRepo } from './notificationSettings';
import { createWebAccountRepo } from '../local/account';
import { createMockPublishDefaultRepo } from './publishDefault';
import { createMockQuestionStore, defaultMockQuestionStore } from './questions';

import { MOCK_SPECIAL_ID as SPECIAL, mockDelay, mockWriteRestrictedUntil } from './config';

type S = components['schemas'];

// fixtures 를 고치지 않게 복사해서 쓴다
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const notFound = () => new AppError('NOT_FOUND', 'mock', { status: 404 });
const validation = (field: string, extra: Record<string, unknown> = {}) =>
  new AppError('VALIDATION_FAILED', 'mock', { status: 400, details: { field, ...extra } });

// 연락처 흉내 (서버는 한국 전화번호·이메일·SNS 정규식). mock 은 대충만
const PHONE = /01[016789]-?\d{3,4}-?\d{4}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
function findPii(text: string): S['PiiCheck']['found'] {
  const found: S['PiiCheck']['found'] = [];
  for (const [type, re] of [['phone', PHONE], ['email', EMAIL]] as const) {
    for (const m of text.matchAll(re)) found.push({ type, span: [m.index ?? 0, (m.index ?? 0) + m[0].length] });
  }
  return found.sort((a, b) => a.span[0] - b.span[0]);
}

const compact = (s: string) => s.replace(/\s+/g, '').toLowerCase();

export function createMockRepos(questionStore: ReturnType<typeof createMockQuestionStore> = defaultMockQuestionStore): Repos {
  // ── 메모리 상태 ──
  const details: Record<string, S['CardDetail']> = {
    'card-1': clone(fx.cardDetail),
    'card-2': clone(fx.cardDetailBlurred),
    'exp-1': clone(fx.cardDetailMine),
    // 하루 한도 확인용 남의 카드 하나 더 (질문 없음)
    'card-3': { ...clone(fx.cardDetail), card: { ...clone(fx.cardDetail.card), experience_id: 'card-3' }, qa: [] },
  };
  const blockedExperiences = new Set<string>();
  const blockedUsers = new Set<string>([SPECIAL.blockedUser]);
  // 다시 만들기 남은 횟수 (기록별). 더 적어보기에 답하면 +1
  const regenLeft: Record<string, number> = {};
  const qaAskedPerCard: Record<string, number> = {};
  let qaAskedToday = 0;
  const patterns: S['Pattern'][] = clone(fx.analysisOut.patterns);
  const criteria: S['Criteria'] = clone(fx.analysisOut.criteria);
  const savedActivities: Record<string, { notify: boolean; savedAt: string }> = {};
  // 공개 상태 (기록별)
  const publishState: Record<string, { hash: string; status: S['CardDetail']['card'] & { visibility: string } }> = {};

  const cardHelp = createMockCardHelp(details, blockedExperiences);

  const findQa = (qaId: string) => {
    for (const [experienceId, d] of Object.entries(details)) {
      const qa = d.qa.find((q) => q.id === qaId);
      if (qa) return { experienceId, detail: d, qa };
    }
    return null;
  };

  const getPublish = (experienceId: string) => {
    if (experienceId === 'exp-other') throw notFound(); // 남의 경험
    publishState[experienceId] ??= {
      hash: fx.publishPreview.preview_hash,
      status: { ...fx.cardMine, experience_id: experienceId, visibility: 'private', published_at: null },
    };
    return publishState[experienceId];
  };

  return {
    archive: createMockArchiveRepo(),
    cardHelp: cardHelp.repo,
    myQuestions: questionStore.repo,
    logs: createMockLogRepo(),
    settings: createMockNotificationSettingsRepo(),
    inbox: createMockInboxRepo(),
    myProfile: createMockMyProfileRepo(),
    home: createMockHomeRepo(),
    account: createWebAccountRepo(),
    publishDefault: createMockPublishDefaultRepo(),
    cards: {
      async list(params = {}) {
        await mockDelay();
        const page = params.cursor === fx.cardList.next_cursor ? fx.cardPage2 : fx.cardList;
        const items = page.items.filter(
          (c) => !blockedExperiences.has(c.experience_id) && (!params.genre || c.genre === params.genre),
        );
        return toCardPage({ items: clone(items), next_cursor: page.next_cursor });
      },
      async detail(experienceId) {
        await mockDelay();
        const d = details[experienceId];
        // 차단한 상대는 티 안 나게 NOT_FOUND (CLAUDE.md 7장)
        if (!d || blockedExperiences.has(experienceId)) throw notFound();
        return toCardDetail(clone(d));
      },
      async react({ experienceId, chip, note = null }) {
        await mockDelay();
        const d = details[experienceId];
        if (!d || blockedExperiences.has(experienceId)) throw notFound();
        if (chip !== REACTION_HELPFUL) cardHelp.clear(experienceId);
        d.my_reaction = chip;
        d.my_reaction_note = note;
        return toReaction({ experience_id: experienceId, chip, note });
      },
      async related({ questionId }) {
        await mockDelay();
        // 관련 경험 0개 흉내: q-empty, mock 질문 목록의 상상해보기(…-4) — EXP-01c 화면 확인용
        if (questionId === SPECIAL.relatedEmptyQuestion || questionId.endsWith(SPECIAL.relatedEmptySuffix)) return toRelatedPage({ items: [], next_cursor: null });
        if (questionId === 'q-missing') throw notFound();
        return toRelatedPage(clone(fx.relatedOut));
      },
      async search({ q, group = 'all' }) {
        await mockDelay();
        if (compact(q).length < 2) {
          const empty = { items: [], total: 0, next_cursor: null };
          return toSearchResult({ activities: empty, content: empty, qa: empty, suggestions: [] });
        }
        const all = clone(fx.searchAll);
        // mock: '축체'(오타)면 결과 없음 + 혹시 이 활동인가요 (EXP-03b)
        if (compact(q).includes('축체')) {
          const none = { items: [], total: 0, next_cursor: null };
          return toSearchResult({ activities: none, content: none, qa: none, suggestions: [{ ...fx.searchAll.activities.items[0], name: '대학 축제 운영', matches: [] }] });
        }
        if (group === 'all') return toSearchResult(all);
        return toSearchResult({
          activities: group === 'activities' ? all.activities : null,
          content: group === 'content' ? all.content : null,
          qa: group === 'qa' ? all.qa : null,
          suggestions: [],
        });
      },
    },

    questions: {
      async regenerate(experienceId) {
        await mockDelay();
        regenLeft[experienceId] ??= QUESTION_REGEN_PER_WINDOW;
        if (regenLeft[experienceId] <= 0) {
          throw new AppError('QUESTION_REGEN_LIMIT', 'mock', {
            status: 429,
            details: { limit: QUESTION_REGEN_PER_WINDOW, window_hours: QUESTION_REGEN_WINDOW_HOURS },
          });
        }
        regenLeft[experienceId] -= 1;
        return questionStore.regenerate(experienceId);
      },
      async retry(experienceId) {
        await mockDelay();
        return questionStore.retry(experienceId);
      },
      async answer(questionId, text) {
        await mockDelay();
        if (questionId !== 'wm-1') throw notFound(); // 더 적어보기(write_more) 질문만
        if (!text.trim()) throw validation('text');
        // 답할 때마다 다시 만들기 1번 더 (wm-1 은 exp-1 의 질문)
        regenLeft['exp-1'] = (regenLeft['exp-1'] ?? QUESTION_REGEN_PER_WINDOW) + 1;
        return toAnswerResult(clone(fx.answerOut));
      },
    },

    analysis: {
      async get() {
        await mockDelay();
        return toAnalysis({ ...clone(fx.analysisOut), patterns: clone(patterns), criteria: clone(criteria) });
      },
      async publicSentence() {
        await mockDelay();
        return criteria.edited_public ?? criteria.public ?? null;
      },
      async confirmedSentence() {
        await mockDelay();
        return confirmedPublicText(clone(criteria));
      },
      async preview() {
        await mockDelay();
        const a = fx.analysisOut;
        return toAnalysisPreview({
          recordCount: a.record_count,
          analyzed: true,
          patterns: patterns.map((p) => ({ text: p.text, edited_text: p.edited_text, hidden: false, excluded: false, reask: p.reask, evidence: p.evidence })),
        });
      },
      async criteriaFeedback({ feedback, editedPrivate = null, editedPublic = null }) {
        await mockDelay();
        if (criteria.private == null && criteria.public == null) throw notFound(); // 문장이 아직 없음
        criteria.feedback = feedback;
        criteria.reask = false;
        if (feedback === 'edit') {
          if (editedPrivate != null) criteria.edited_private = editedPrivate;
          if (editedPublic != null) criteria.edited_public = editedPublic;
        }
        return toCriteria(clone(criteria));
      },
      async criteriaRetry() {
        await mockDelay();
        if (criteria.retry_left <= 0) throw new AppError('ANALYSIS_CRITERIA_LIMIT', 'mock', { status: 429, details: { limit: ANALYSIS_CRITERIA_RETRY_PER_DAY } });
        criteria.retry_left -= 1;
        // 응답과 고친 문장은 지워짐 (API 명세 /criteria/retry)
        Object.assign(criteria, { private: fx.criteriaRetried.private, public: fx.criteriaRetried.public, feedback: null, edited_private: null, edited_public: null, reask: false });
        return toCriteria(clone(criteria));
      },
      async feedback({ patternId, feedback, editedText = null }) {
        await mockDelay();
        const p = patterns.find((x) => x.id === patternId);
        if (!p) throw notFound();
        p.feedback = feedback;
        p.edited_text = feedback === 'edit' ? editedText : null;
        // "아니에요"면 숨김
        return toFeedbackPattern({ pattern: { ...clone(p), hidden: feedback === 'no' } });
      },
    },

    publish: {
      async preview(experienceId, visibility) {
        await mockDelay();
        // 학교 인증이 나중이라 베타에선 profile 공개가 늘 막힘 (CLAUDE.md 4장)
        if (visibility === 'profile') throw new AppError('PROFILE_VERIFICATION_REQUIRED', 'mock', { status: 403 });
        const state = getPublish(experienceId);
        return toPublishPreview({ ...clone(fx.publishPreview), preview_hash: state.hash });
      },
      async confirm(input) {
        await mockDelay();
        if (input.visibility === 'profile') throw new AppError('PROFILE_VERIFICATION_REQUIRED', 'mock', { status: 403 });
        const state = getPublish(input.experienceId);
        // exp-stale: 처음 확정은 결과가 달라졌다고 하고 새 hash 를 준다
        if (input.experienceId === SPECIAL.staleExperience && state.hash === fx.publishPreview.preview_hash) {
          state.hash = 'hash-2';
        }
        if (input.previewHash !== state.hash) {
          const preview = { ...clone(fx.publishPreview), preview_hash: state.hash };
          // 서버와 같게 details = 새 미리보기 응답 통째 (server/app/publish/router.py confirm)
          throw new AppError('PUBLISH_PREVIEW_STALE', 'mock', { status: 409, details: preview });
        }
        const publishedAt = '2026-12-22T09:00:00Z';
        state.status = { ...state.status, visibility: input.visibility, published_at: publishedAt, accept_questions: input.acceptQuestions };
        return toPublishConfirm({ ...clone(fx.publishConfirm), experience_id: input.experienceId, accept_questions: input.acceptQuestions });
      },
      async unpublish(experienceId) {
        await mockDelay();
        const state = getPublish(experienceId);
        state.status.visibility = 'private';
        return toUnpublish({ experience_id: experienceId, visibility: 'private' });
      },
      async settings(experienceId, acceptQuestions) {
        await mockDelay();
        const state = getPublish(experienceId);
        if (state.status.visibility === 'private') throw notFound(); // 공개된 카드만
        state.status.accept_questions = acceptQuestions;
        return toPublishSettings({ experience_id: experienceId, accept_questions: acceptQuestions });
      },
      async status(experienceId) {
        await mockDelay();
        const { status } = getPublish(experienceId);
        return toPublishStatus({
          experience_id: experienceId,
          visibility: status.visibility as S['PublishStatus']['visibility'],
          published_at: status.published_at,
          accept_questions: status.accept_questions,
          changed_since_publish: status.visibility !== 'private',
        });
      },
    },

    activities: {
      async search(q) {
        await mockDelay();
        // 서버는 초성·별칭도 찾지만 mock 은 글자 포함만 (+ 줄임말 '과준' 하나만 흉내)
        if (compact(q).length < ACTIVITY_SEARCH_MIN_CHARS) return [];
        if (compact(q).includes(SPECIAL.activitySearchFail)) throw new AppError('NETWORK', 'mock: 검색 실패');
        if (compact(q).includes('과준')) return toActivitySearch({ items: clone(fx.activitySearch.items).filter((a) => a.name.includes('과제전')) });
        const items = fx.activitySearch.items.filter((a) => compact(a.name).includes(compact(q)));
        return toActivitySearch({ items: clone(items).slice(0, ACTIVITY_SEARCH_MAX) });
      },
      async page(activityId) {
        await mockDelay();
        const base = activityId === 'act-1' ? fx.activityPage : activityId === 'act-2' ? fx.activityPageFew : null;
        if (!base) throw notFound();
        return toActivityPage({ ...clone(base), saved: !!savedActivities[activityId], notify: savedActivities[activityId]?.notify ?? false });
      },
      async save(activityId, notify) {
        await mockDelay();
        savedActivities[activityId] = { notify, savedAt: savedActivities[activityId]?.savedAt ?? new Date().toISOString() };
        return toActivitySave({ activity_id: activityId, saved: true, notify });
      },
      async unsave(activityId) {
        await mockDelay();
        delete savedActivities[activityId];
        return toActivitySave({ activity_id: activityId, saved: false, notify: false });
      },
      async saved() {
        await mockDelay();
        const all = fx.activitySearch.items;
        return toSavedActivities({
          items: Object.entries(savedActivities)
            .sort(([, a], [, b]) => b.savedAt.localeCompare(a.savedAt))
            .flatMap(([id, s]) => {
              const a = all.find((x) => x.id === id);
              return a ? [{ id, name: a.name, organizer: a.organizer, genre: a.genre, type: a.type, experience_count: a.record_count, notify: s.notify, saved_at: s.savedAt }] : [];
            }),
        });
      },
      async byGenre(genre) {
        await mockDelay();
        return toGenreActivities({ items: fx.activitySearch.items.filter((a) => a.genre === genre).map(({ id, name, organizer, genre: g, type, record_count }) => ({ id, name, organizer, genre: g, type, experience_count: record_count })) });
      },
    },

    pii: {
      async check(text) {
        await mockDelay();
        const found = findPii(text);
        const cleaned = text.replace(PHONE, '').replace(EMAIL, '').replace(/ {2,}/g, ' ').trim();
        return toPiiCheck({ found, cleaned });
      },
    },

    profiles: {
      async getPublic(userId) {
        await mockDelay();
        if (blockedUsers.has(userId) || userId !== 'user-2') throw notFound();
        return toPublicProfile(clone(fx.publicProfile));
      },
    },

    recordAi: {
      async summarize(experienceId) {
        await mockDelay();
        if (experienceId === SPECIAL.summarizeFailExperience) throw new AppError('AI_UNAVAILABLE', 'mock', { status: 503 });
        if (experienceId !== 'exp-1') throw notFound();
        return toSummarize(clone(fx.summarize));
      },
      async flowSummary(experienceId) {
        await mockDelay();
        if (experienceId !== 'exp-1') throw notFound();
        return toFlowSummary(clone(fx.flowSummary));
      },
    },

    // 서버 server/app/qa/service.py 규칙을 흉내 (12/29 Q1). 상태는 details[카드].qa 에 직접
    qa: {
      async ask({ experienceId, question }) {
        await mockDelay();
        const d = details[experienceId];
        if (!d || blockedExperiences.has(experienceId)) throw notFound();
        if (d.card.is_mine) throw validation('experience_id');
        if (!d.card.accept_questions) throw new AppError('FORBIDDEN', 'mock: 질문 받기 꺼짐', { status: 403 });
        const length = Array.from(question.trim()).length;
        if (length < QA_QUESTION_MIN || length > QA_QUESTION_MAX) throw validation('question');
        if (findPii(question).length) throw validation('question', { pii: true });
        if (mockWriteRestrictedUntil()) throw new AppError('WRITE_RESTRICTED', 'mock', { status: 403, details: { until: mockWriteRestrictedUntil() } });
        if ((qaAskedPerCard[experienceId] ?? 0) >= QA_PER_CARD_MAX) throw new AppError('QA_PER_CARD_LIMIT', 'mock', { status: 429 });
        if (qaAskedToday >= QA_DAILY_MAX) throw new AppError('QA_DAILY_LIMIT', 'mock', { status: 429 });
        qaAskedPerCard[experienceId] = (qaAskedPerCard[experienceId] ?? 0) + 1;
        qaAskedToday += 1;
        const item: S['CardQa'] = {
          id: `qa-new-${qaAskedToday}`,
          question: question.trim(),
          answer: null,
          answer_hidden: false,
          status: 'waiting',
          created_at: new Date().toISOString(),
          answered_at: null,
          answer_edited: false,
          asker_nickname: '궁금한 두더지',
          is_mine: true,
          curious_count: 0,
          i_curious: false,
          i_helpful: false,
          helpful_count: 0,
          helpful_reasons: [],
        };
        d.qa.push(item);
        d.card.qa_count += 1;
        return toCardQa(clone(item));
      },
      async edit(qaId, question) {
        await mockDelay();
        const found = findQa(qaId);
        if (!found || !found.qa.is_mine) throw notFound();
        if (found.qa.answer !== null) throw new AppError('FORBIDDEN', 'mock: 답변이 달린 질문', { status: 403 });
        const length = Array.from(question.trim()).length;
        if (length < QA_QUESTION_MIN || length > QA_QUESTION_MAX) throw validation('question');
        found.qa.question = question.trim();
        return toCardQa(clone(found.qa));
      },
      async remove(qaId) {
        await mockDelay();
        const found = findQa(qaId);
        if (!found || !found.qa.is_mine) throw notFound();
        if (found.qa.answer !== null) throw new AppError('FORBIDDEN', 'mock: 답변이 달린 질문', { status: 403 });
        found.detail.qa = found.detail.qa.filter((q) => q.id !== qaId);
        found.detail.card.qa_count -= 1;
      },
      async answer(qaId, answer) {
        await mockDelay();
        const found = findQa(qaId);
        if (!found || !found.detail.card.is_mine) throw notFound();
        const length = Array.from(answer.trim()).length;
        if (length < QA_ANSWER_MIN || length > QA_ANSWER_MAX) throw validation('answer');
        if (findPii(answer).length) throw validation('answer', { pii: true });
        if (mockWriteRestrictedUntil()) throw new AppError('WRITE_RESTRICTED', 'mock', { status: 403, details: { until: mockWriteRestrictedUntil() } });
        const first = found.qa.answer === null;
        found.qa.answer = answer.trim();
        found.qa.status = 'answered';
        found.qa.answered_at ??= new Date().toISOString();
        found.qa.answer_edited = !first;
        return toCardQa(clone(found.qa));
      },
      async deleteAnswer(qaId) {
        await mockDelay();
        const found = findQa(qaId);
        if (!found || !found.detail.card.is_mine) throw notFound();
        Object.assign(found.qa, { answer: null, status: 'waiting', answered_at: null, answer_edited: false, helpful_count: 0, helpful_reasons: [] });
        return toCardQa(clone(found.qa));
      },
      async curious(qaId, on) {
        await mockDelay();
        const found = findQa(qaId);
        if (!found) throw notFound();
        if (found.qa.is_mine || found.detail.card.is_mine) throw validation('qa_id');
        if (on !== found.qa.i_curious) found.qa.curious_count += on ? 1 : -1;
        found.qa.i_curious = on;
        return toQaCurious({ qa_id: qaId, curious_count: found.qa.curious_count, i_curious: on });
      },
      async answerHelpful(qaId, { chip, text }) {
        await mockDelay();
        const found = findQa(qaId);
        if (!found) throw notFound();
        if (found.detail.card.is_mine || found.qa.answer === null) throw validation('qa_id');
        if (!(HELPFUL_CHIPS as readonly string[]).includes(chip)) throw validation('chip');
        if (chip === HELPFUL_OTHER && !text?.trim()) throw validation('text');
        // 답변마다 1번 (서버 12/27, 명세는 1카드 1회 — 명세_차이 B-19)
        if (found.qa.i_helpful) throw new AppError('HELPFUL_ALREADY_SENT', 'mock', { status: 409 });
        found.qa.i_helpful = true;
        found.qa.helpful_count += 1;
      },
    },

    reports: {
      targets: REPORT_TARGET_TYPES,
      async report(input) {
        await mockDelay();
        if (!(REPORT_REASONS as readonly string[]).includes(input.reason)) throw validation('reason');
        if (input.reason === REPORT_OTHER && !input.note?.trim()) throw validation('note');
        // 카드·사용자·AI 질문은 서버에 아직 없음 (B-29·B-30). 흉내: 신고한 카드와 차단한 사람의 카드는 안 보임
        if (input.targetType === 'ai_question') return { targetId: input.targetId, targetType: input.targetType, blocked: false };
        if (input.targetType === 'card' || input.targetType === 'user') {
          const d = details[input.targetId];
          if (!d) throw notFound();
          if (d.card.is_mine) throw validation('target_id');
          if (input.targetType === 'card' || input.block) blockedExperiences.add(input.targetId);
          return { targetId: input.targetId, targetType: input.targetType, blocked: input.block };
        }
        const found = findQa(input.targetId);
        if (!found) throw notFound();
        // 신고한 사람 화면에서 바로 숨김: 질문은 목록에서 빠지고, 답변은 answer_hidden (서버 list_for_card·_SELECT)
        if (input.targetType === 'qa_question') {
          if (found.qa.is_mine) throw validation('qa_id');
          found.detail.qa = found.detail.qa.filter((q) => q.id !== input.targetId);
        } else {
          if (found.qa.answer === null || found.detail.card.is_mine) throw validation('qa_id');
          Object.assign(found.qa, { answer: null, answer_hidden: true });
        }
        // 차단하면 서로 안 보임 → 질문자면 그 사람 질문이, 카드 주인이면 그 카드가 안 보임 (mock 은 카드만 흉내)
        if (input.block && input.targetType === 'qa_answer') blockedExperiences.add(found.experienceId);
        return toReportResult({ qa_id: input.targetId, target: input.targetType === 'qa_answer' ? 'answer' : 'question', blocked: input.block });
      },
      async deleted(reportId) {
        await mockDelay();
        if (reportId !== SPECIAL.deletedReport) throw notFound();
        return toDeletedReport(clone(fx.deletedReport));
      },
    },
  };
}

export { MOCK_SPECIAL_ID, setMockArchiveScenario, setMockDelay, setMockWriteRestricted } from './config';
export { setMockQuestionScenario, type QuestionScenario } from './questions';
