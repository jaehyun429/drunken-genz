// P6 예외 점검 (12/29) — 아주 긴 글·최대 글자 수·이모지. 앱 검사기는 모두 DB char_length 처럼 '글자(코드포인트)'로 센다
// 이모지 하나 = JS length 2 (UTF-16) 지만 한 글자로 세야 DB 와 맞음. 결과는 docs/spec/P6_점검.md
import { describe, expect, it } from '@jest/globals';

import { EMPTY_FIELDS, validateForSave, type RecordFields } from '@/features/record/fields';
import { nicknameProblem } from '@/features/profile/nickname';
import { formFromProfile, profileProblems } from '@/features/profile/profileForm';
import { helpfulProblem, lengthProblem, reportProblem } from '@/features/qa/format';
import { normalizeTime } from '@/features/notifications/reminder';
import { exportHtml, exportText } from '@/features/export/exportDoc';
import { ACTIVITY_NAME_MAX, NICKNAME_MAX, ONE_LINER_MAX, PROFILE_BIO_MAX, QA_ANSWER_MAX, QA_QUESTION_MAX } from '@/constants/limits';
import type { MyExperience, MyProfile } from '@/models';

const E = '🐹'; // 서로게이트 쌍 (JS length 2)
const many = (n: number, ch = E) => ch.repeat(n);

const ok: RecordFields = { ...EMPTY_FIELDS, activityName: '대학 축제', genre: '행사 운영', role: '부스 운영', periodStart: '2026-03', periodEnd: '2026-06', didChips: ['현장 운영'], situationChips: ['혼잡'] };
const problems = (f: Partial<RecordFields>) => validateForSave({ ...ok, ...f }).map((p) => p.field);

describe('이모지는 한 글자 (DB char_length 와 같음)', () => {
  it('기록: 활동명 40·한 줄 100 경계', () => {
    expect(many(ACTIVITY_NAME_MAX).length).toBe(ACTIVITY_NAME_MAX * 2);
    expect(problems({ activityName: many(ACTIVITY_NAME_MAX) })).toEqual([]);
    expect(problems({ activityName: many(ACTIVITY_NAME_MAX + 1) })).toContain('activityName');
    expect(problems({ oneLiner: many(ONE_LINER_MAX) })).toEqual([]);
    expect(problems({ oneLiner: many(ONE_LINER_MAX + 1) })).toContain('oneLiner');
  });

  it('닉네임 10 · 프로필 한 문장 100', () => {
    expect(nicknameProblem(many(NICKNAME_MAX))).toBeNull();
    expect(nicknameProblem(many(NICKNAME_MAX + 1))).not.toBeNull();
    const p: MyProfile = { userId: 'u', nickname: '하영', school: null, majorField: null, grade: null, bio: null, schoolVerified: false, show: { school: false, major: false, grade: false, bio: false, qa: false }, updatedAt: 't' };
    expect(profileProblems({ ...formFromProfile(p), bio: many(PROFILE_BIO_MAX) }).bio).toBeUndefined();
    expect(profileProblems({ ...formFromProfile(p), bio: many(PROFILE_BIO_MAX + 1) }).bio).toBeDefined();
  });

  it('Q&A 질문 500 · 답변 500 · 도움 이유·신고 기타 80', () => {
    expect(lengthProblem(many(QA_QUESTION_MAX), 10, QA_QUESTION_MAX)).toBeNull();
    expect(lengthProblem(many(QA_QUESTION_MAX + 1), 10, QA_QUESTION_MAX)).not.toBeNull();
    expect(lengthProblem(many(QA_ANSWER_MAX), 1, QA_ANSWER_MAX)).toBeNull();
    expect(helpfulProblem('기타', many(80))).toBeNull();
    expect(helpfulProblem('기타', many(81))).not.toBeNull();
    expect(reportProblem('기타', many(80))).toBeNull();
  });
});

describe('아주 긴 글·이상한 입력', () => {
  it('공백만·줄바꿈만은 빈 글', () => {
    expect(problems({ activityName: ' \n\t ' })).toContain('activityName');
    expect(lengthProblem('\n\n\n', 1, 500)).toBe('내용을 적어 주세요');
  });

  it('리마인드 시간에 이상한 글자', () => {
    expect(normalizeTime('🐹:00')).toBeNull();
    expect(normalizeTime('21:00:00')).toBeNull();
  });

  it('내보내기: 1만 자 글·HTML 특수문자도 깨지지 않음', () => {
    const e = { id: 'e', status: 'done', activityName: `<script>${many(40)}`, officialActivityId: null, officialPeriod: null, genre: '기타', type: null, role: '역할', periodStart: '2026-01', periodEnd: null, place: null, didChips: ['가'], didNotes: {}, customChips: [], conditions: {}, situationChips: [], situationNotes: {}, emotionChips: [], oneLiner: '가'.repeat(10_000), aiTags: [], visibility: 'private', acceptQuestions: true, pinned: false, publishedAt: null, createdAt: 't', updatedAt: 't' } as unknown as MyExperience;
    const html = exportHtml([e], ['chips', 'text']);
    expect(html).not.toContain('<script>');
    expect(exportText([e], ['text'])).toContain('가'.repeat(10_000));
  });
});
