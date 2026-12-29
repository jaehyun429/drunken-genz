import { describe, expect, it } from '@jest/globals';

import type { MyExperience } from '@/models';

import { exportHtml, exportText, startYear } from './exportDoc';

const e = {
  id: 'e1',
  status: 'done',
  activityName: '축제 <운영>',
  officialActivityId: null,
  officialPeriod: null,
  genre: '행사 운영',
  type: '학생회·행사',
  role: '스태프',
  periodStart: '2026-05',
  periodEnd: '2026-06',
  place: null,
  didChips: ['현장 운영'],
  didNotes: { '현장 운영': '부스 동선 짜기' },
  customChips: [],
  conditions: { scale: ['6~15명'], my_role: ['팀원'] },
  situationChips: ['당일 누락·변경'],
  situationNotes: {},
  emotionChips: ['뿌듯했다'],
  oneLiner: '순서표가 제일 쓸모 있었다',
  aiTags: [],
  visibility: 'private',
  acceptQuestions: true,
  pinned: false,
  publishedAt: null,
  createdAt: 't',
  updatedAt: 't',
} as unknown as MyExperience;

describe('내보내기 글 (EXP-DT)', () => {
  it('텍스트 — 고른 내용만', () => {
    expect(exportText([e], ['chips'])).toBe('■ 축제 <운영>\n행사 운영 · 학생회·행사 · 스태프 · 2026.05~2026.06 · 끝\n- 주로 한 일: 현장 운영\n- 조건: 규모 6~15명 / 내 역할 팀원\n- 상황: 당일 누락·변경\n- 느낀 점: 뿌듯했다');
    expect(exportText([e], ['text'])).toContain('- 현장 운영: 부스 동선 짜기\n- 한 줄: 순서표가 제일 쓸모 있었다');
  });

  it('HTML — 글자는 이스케이프', () => {
    const html = exportHtml([e], ['chips', 'text']);
    expect(html).toContain('<h2>축제 &lt;운영&gt;</h2>');
    expect(html).not.toContain('<운영>');
    expect(html).toContain('내 경험 (1개)');
  });

  it('시작한 해', () => {
    expect(startYear(e)).toBe('2026');
  });
});
