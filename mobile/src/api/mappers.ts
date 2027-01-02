// 서버 응답(snake_case) → 앱 모델(camelCase). 순수 함수만 (ROADMAP P2-T1)
// 서버가 칸 이름을 바꾸거나 null 을 더 보내도 여기 한 곳만 고친다 (응답 호환 규칙)
import type { components } from '@server-api';

import {
  CRITERIA_FEEDBACKS,
  PATTERN_FEEDBACKS,
  PATTERN_REASKS,
  PII_TYPES,
  QA_STATUSES,
  QUESTION_TYPES,
  VISIBILITIES,
  pickEnum,
  type ActivitySearchItem,
  type Analysis,
  type Criteria,
  type AnswerResult,
  type BatchStarted,
  type Card,
  type CardDetail,
  type CardQa,
  type DeletedReport,
  type QaCuriousState,
  type QaReportInput,
  type ReportResult,
  type Evidence,
  type FlowSummary,
  type Page,
  type Pattern,
  type PiiCheck,
  type ProfileField,
  type PublicProfile,
  type PublishConfirmResult,
  type PublishPreview,
  type PublishSettingsResult,
  type PublishStatus,
  type Reaction,
  type RelatedCard,
  type SavedQuestion,
  type SearchActivity,
  type SearchContent,
  type SearchGroup,
  type SearchQa,
  type ActivityPage,
  type ActivityQa,
  type ActivitySaveState,
  type GenreActivity,
  type SavedActivity,
  type SearchResult,
  type SummarizeSuggestion,
  type UnpublishResult,
} from '@/models';

import type {
  FlowSummaryRaw,
  PublicProfileRaw,
  SummarizeRaw,
} from './manual-types';

type S = components['schemas'];
// 검색 묶음 세 개(SearchActivityPage·SearchContentPage·SearchQaPage)의 공통 모양
type SearchPageRaw<R> = { items: R[]; total: number; next_cursor: string | null };

// ── 카드 (재현) ──
export function toCard(raw: S['PublicCard']): Card {
  const official = raw.official_activity;
  return {
    id: raw.experience_id,
    activityName: raw.activity_name,
    genre: raw.genre,
    role: raw.role,
    didChips: raw.did_chips ?? [],
    oneLiner: raw.one_liner,
    official: official
      ? { name: official.name, verified: official.verified, org: official.org ?? null, period: official.period ?? null }
      : null,
    publishedAt: raw.published_at,
    acceptQuestions: raw.accept_questions,
    qaCount: raw.qa_count,
    isMine: raw.is_mine,
    period: { start: raw.period_start ?? null, end: raw.period_end ?? null, hidden: raw.period_hidden ?? false },
    blurred: raw.blurred ?? false,
  };
}

export function toCardPage(raw: S['CardList']): Page<Card> {
  return { items: raw.items.map(toCard), nextCursor: raw.next_cursor };
}

export function toCardQa(raw: S['CardQa']): CardQa {
  return {
    id: raw.id,
    question: raw.question,
    answer: raw.answer,
    answerHidden: raw.answer_hidden,
    status: pickEnum(raw.status, QA_STATUSES, 'CardQa.status'),
    createdAt: raw.created_at,
    answeredAt: raw.answered_at,
    answerEdited: raw.answer_edited,
    askerNickname: raw.asker_nickname,
    isMine: raw.is_mine,
    curiousCount: raw.curious_count,
    iCurious: raw.i_curious,
    iHelpful: raw.i_helpful,
    helpfulCount: raw.helpful_count,
    helpfulReasons: (raw.helpful_reasons ?? []).map((r) => ({ chip: r.chip, text: r.text ?? null })),
  };
}

export function toCardDetail(raw: S['CardDetail']): CardDetail {
  const d = raw.detail;
  return {
    card: toCard(raw.card),
    body: {
      situationChips: d.situation_chips ?? [],
      situationNotes: d.situation_notes ?? {},
      emotionChips: d.emotion_chips ?? [],
      conditions: d.conditions ?? {},
      didNotes: d.did_notes ?? {},
      flowSummary: d.flow_summary ?? null,
      status: d.status ?? null,
      type: d.type ?? null,
      // 상세 본문의 기간은 공개 스냅샷 값. 숨김 여부는 카드 쪽(card.period.hidden)이 정한다
      period: { start: d.period_start ?? null, end: d.period_end ?? null, hidden: raw.card.period_hidden ?? false },
      place: d.place ?? null,
    },
    qa: raw.qa.map(toCardQa),
    myReaction: raw.my_reaction ? { chip: raw.my_reaction, note: raw.my_reaction_note ?? null } : null,
    helpfulReactions: raw.helpful_reactions ?? null,
  };
}

export function toRelatedPage(raw: S['RelatedOut']): Page<RelatedCard> {
  return { items: raw.items.map((i) => ({ card: toCard(i.card), reason: i.reason })), nextCursor: raw.next_cursor };
}

export function toReaction(raw: S['ReactionOut']): Reaction {
  return { experienceId: raw.experience_id, chip: raw.chip, note: raw.note ?? null };
}

// ── 질문·분석 (재현) ──
export function toSavedQuestion(raw: S['SavedQuestion']): SavedQuestion {
  return {
    id: raw.id,
    experienceId: raw.experience_id,
    sourceActivityName: raw.source_activity_name,
    type: pickEnum(raw.type, QUESTION_TYPES, 'SavedQuestion.type'),
    axis: raw.axis,
    text: raw.text,
    source: raw.source,
    memo: raw.memo,
    isDone: raw.is_done,
    doneDismissed: raw.done_dismissed,
    linkedExperienceId: raw.linked_experience_id,
    relatedNew: raw.related_new,
    createdAt: raw.created_at,
  };
}

function toEvidence(raw: S['Evidence']): Evidence {
  return { experienceId: raw.experience_id, activityName: raw.activity_name, logId: raw.log_id, logDate: raw.log_date };
}

function toPattern(raw: S['Pattern']): Pattern {
  return {
    id: raw.id,
    text: raw.text,
    evidence: raw.evidence.map(toEvidence),
    feedback: raw.feedback == null ? null : pickEnum(raw.feedback, PATTERN_FEEDBACKS, 'Pattern.feedback'),
    editedText: raw.edited_text,
    reask: raw.reask == null ? null : pickEnum(raw.reask, PATTERN_REASKS, 'Pattern.reask'),
    reaskNewCount: raw.reask_new_count,
    hidden: false,
  };
}

export function toCriteria(raw: S['Criteria']): Criteria {
  return {
    private: raw.private ?? null,
    public: raw.public ?? null,
    retryLeft: raw.retry_left ?? 0,
    feedback: raw.feedback == null ? null : pickEnum(raw.feedback, CRITERIA_FEEDBACKS, 'Criteria.feedback'),
    editedPrivate: raw.edited_private ?? null,
    editedPublic: raw.edited_public ?? null,
    reask: raw.reask ?? false,
  };
}

export function toAnalysis(raw: S['AnalysisOut']): Analysis {
  return {
    locked: raw.locked,
    recordCount: raw.record_count,
    patterns: raw.patterns.map(toPattern),
    criteria: toCriteria(raw.criteria),
    savedQuestions: raw.saved_questions.map(toSavedQuestion),
    lastUpdated: raw.last_updated,
    hasNewRecords: raw.has_new_records,
    reaskCount: raw.reask_count,
  };
}

// 피드백 응답: 바뀐 패턴 하나 (hidden 포함)
export function toFeedbackPattern(raw: S['FeedbackOut']): Pattern {
  return { ...toPattern(raw.pattern), hidden: raw.pattern.hidden };
}

export function toAnswerResult(raw: S['AnswerOut']): AnswerResult {
  return { id: raw.id, answeredAt: raw.answered_at };
}

export function toBatchStarted(raw: S['BatchStarted']): BatchStarted {
  return {
    batchId: raw.batch_id,
    status: pickEnum(raw.status, ['pending'] as const, 'BatchStarted.status'),
    generation: raw.generation ?? null,
    note: raw.note ?? null,
  };
}

// ── 공식 활동·공개·연락처 (소윤, manual-types) ──
export function toActivitySearch(raw: S['ActivitySearch']): ActivitySearchItem[] {
  return raw.items.map((i) => ({
    id: i.id,
    name: i.name,
    organizer: i.organizer ?? null,
    recordCount: i.record_count ?? null,
    genre: i.genre ?? null,
    type: i.type ?? null,
    hasOrgs: i.has_orgs ?? false,
  }));
}

export function toPublishPreview(raw: S['PublishPreview']): PublishPreview {
  return {
    card: toCard(raw.preview),
    maskSuggestions: raw.mask_suggestions.map((m) => ({ ...m, suggested: m.suggested ?? null })),
    piiWarnings: raw.pii_warnings.map((w) => ({ field: w.field, chip: w.chip ?? null, pattern: pickEnum(w.pattern, PII_TYPES, 'PiiWarning.pattern') })),
    previewHash: raw.preview_hash,
  };
}

export function toPublishConfirm(raw: S['PublishConfirm']): PublishConfirmResult {
  return {
    experienceId: raw.experience_id,
    visibility: pickEnum(raw.visibility, VISIBILITIES, 'PublishConfirm.visibility'),
    publishedAt: raw.published_at,
    acceptQuestions: raw.accept_questions,
    masked: raw.masked ?? [],
  };
}

export function toUnpublish(raw: S['Unpublish']): UnpublishResult {
  return { experienceId: raw.experience_id };
}

export function toPublishSettings(raw: S['PublishSettings']): PublishSettingsResult {
  return { experienceId: raw.experience_id, acceptQuestions: raw.accept_questions };
}

export function toPublishStatus(raw: S['PublishStatus']): PublishStatus {
  return {
    experienceId: raw.experience_id,
    visibility: pickEnum(raw.visibility, VISIBILITIES, 'PublishStatus.visibility'),
    publishedAt: raw.published_at,
    acceptQuestions: raw.accept_questions,
    changedSincePublish: raw.changed_since_publish,
  };
}

export function toPiiCheck(raw: S['PiiCheck']): PiiCheck {
  return { found: raw.found.map((f) => ({ type: pickEnum(f.type, PII_TYPES, 'PiiCheck.found.type'), span: [f.span[0] ?? 0, f.span[1] ?? 0] as [number, number] })), cleaned: raw.cleaned };
}

// ── 찾아보기 검색 (재현, manual-types) ──
function toMatch(raw: S['SearchMatch']) {
  return { field: raw.field, key: raw.key ?? null, text: raw.text, start: raw.start, end: raw.end };
}

function toGroup<R, T>(raw: SearchPageRaw<R> | null, map: (r: R) => T): SearchGroup<T> | null {
  return raw ? { items: raw.items.map(map), total: raw.total, nextCursor: raw.next_cursor } : null;
}

function toSearchActivity(raw: S['SearchActivity']): SearchActivity {
  return {
    id: raw.id,
    name: raw.name,
    organizer: raw.organizer ?? null,
    genre: raw.genre ?? null,
    type: raw.type ?? null,
    experienceCount: raw.experience_count ?? null,
    matches: raw.matches.map(toMatch),
  };
}

function toSearchContent(raw: S['SearchContent']): SearchContent {
  return { card: toCard(raw.card), matches: raw.matches.map(toMatch) };
}

function toSearchQa(raw: S['SearchQa']): SearchQa {
  return {
    id: raw.id,
    experienceId: raw.experience_id,
    activityName: raw.activity_name,
    question: raw.question,
    answer: raw.answer,
    status: pickEnum(raw.status, QA_STATUSES, 'SearchQa.status'),
    isMine: raw.is_mine,
    matches: raw.matches.map(toMatch),
  };
}

export function toSearchResult(raw: S['SearchOut']): SearchResult {
  return {
    activities: toGroup(raw.activities, toSearchActivity),
    content: toGroup(raw.content, toSearchContent),
    qa: toGroup(raw.qa, toSearchQa),
    suggestions: (raw.suggestions ?? []).map(toSearchActivity),
  };
}

export function toGenreActivities(raw: S['ActivityListOut']): GenreActivity[] {
  return raw.items.map((a) => ({ id: a.id, name: a.name, organizer: a.organizer, genre: a.genre, type: a.type, experienceCount: a.experience_count }));
}

// ── 서버 미구현 7개 (소윤, manual-types) ──
// 키가 없으면 비공개, null 이면 미입력
function toProfileField<K extends 'school' | 'major_field' | 'grade'>(raw: PublicProfileRaw, key: K): ProfileField<string> {
  if (!(key in raw) || raw[key] === undefined) return { kind: 'hidden' };
  const value = raw[key];
  return value == null || value === '' ? { kind: 'empty' } : { kind: 'value', value };
}

export function toPublicProfile(raw: PublicProfileRaw): PublicProfile {
  return {
    nickname: raw.nickname,
    school: toProfileField(raw, 'school'),
    major: toProfileField(raw, 'major_field'),
    grade: toProfileField(raw, 'grade'),
    cards: raw.cards.map(toCard),
    qaVisible: raw.qa_visible,
  };
}

export function toSummarize(raw: SummarizeRaw): SummarizeSuggestion {
  return {
    suggestedChips: {
      did: raw.suggested_chips?.did ?? [],
      situation: raw.suggested_chips?.situation ?? [],
      emotion: raw.suggested_chips?.emotion ?? [],
    },
    alreadySelected: raw.already_selected ?? [],
    followUp: raw.follow_up ?? [],
  };
}

export function toFlowSummary(raw: FlowSummaryRaw): FlowSummary {
  return { summary: raw.summary ?? null, logCount: raw.log_count };
}

// ── 활동 페이지 (ACT-01, 재현 #55) ──
const toActivityInfo = (a: S['ActivityInfo']): GenreActivity => ({ id: a.id, name: a.name, organizer: a.organizer, genre: a.genre, type: a.type, experienceCount: a.experience_count });

function toActivityQa(q: S['ActivityQa']): ActivityQa {
  return {
    id: q.id,
    experienceId: q.experience_id,
    question: q.question,
    answer: q.answer_hidden ? null : q.answer,
    answerHidden: q.answer_hidden,
    status: pickEnum(q.status, QA_STATUSES, 'ActivityQa.status'),
    askerNickname: q.asker_nickname,
    curiousCount: q.curious_count,
    helpfulCount: q.helpful_count,
  };
}

export function toActivityPage(raw: S['ActivityPageOut']): ActivityPage {
  return {
    activity: toActivityInfo(raw.activity),
    few: raw.few,
    saved: raw.saved,
    notify: raw.notify,
    reviews: raw.reviews ? { items: raw.reviews.items.map(toCard), total: raw.reviews.total, nextCursor: raw.reviews.next_cursor } : null,
    qa: raw.qa ? { items: raw.qa.items.map(toActivityQa), total: raw.qa.total, nextCursor: raw.qa.next_cursor } : null,
    similar: (raw.similar ?? []).map(toActivityInfo),
  };
}

export function toSavedActivities(raw: S['SavedActivitiesOut']): SavedActivity[] {
  return raw.items.map((a) => ({
    id: a.id,
    name: a.name,
    organizer: a.organizer,
    genre: a.genre,
    type: a.type,
    experienceCount: a.experience_count,
    notify: a.notify,
    savedAt: a.saved_at,
  }));
}

// ── Q&A·신고 (소윤 #44~#46, 12/29 real) ──
export const toQaCurious = (raw: S['QaCurious']): QaCuriousState => ({ qaId: raw.qa_id, curiousCount: raw.curious_count, iCurious: raw.i_curious });

const REPORT_TARGET_OF = { question: 'qa_question', answer: 'qa_answer' } as const;
// 앱 신고 입력 → 서버 body. 서버가 받는 대상은 Q&A 둘뿐 — 다른 대상이 '질문 신고'로 잘못 나가지 않게 타입으로 막음
export function toReportBody(input: QaReportInput): S['ReportIn'] {
  return {
    qa_id: input.targetId,
    target: input.targetType === 'qa_answer' ? 'answer' : 'question',
    reason: input.reason,
    note: input.note?.trim() ? input.note.trim() : null,
    block: input.block,
  };
}
export const toReportResult = (raw: S['ReportOut']): ReportResult => ({ targetId: raw.qa_id, targetType: REPORT_TARGET_OF[raw.target], blocked: raw.blocked });
export const toDeletedReport = (raw: S['DeletedReport']): DeletedReport => ({
  reportId: raw.report_id,
  targetType: REPORT_TARGET_OF[raw.target],
  content: raw.content,
  reason: raw.reason,
  strikes: raw.strikes,
  restrictedUntil: raw.restricted_until,
});

export const toActivitySave = (raw: S['ActivitySaveOut']): ActivitySaveState => ({ activityId: raw.activity_id, saved: raw.saved, notify: raw.notify });
