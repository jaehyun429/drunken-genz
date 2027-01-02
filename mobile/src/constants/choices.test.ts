// 칩·분야 목록 (T5a-2): DB 글자와 같은지, 칩 이름 규칙, 서버가 쓰는 칩 글자와 맞는지
import { describe, expect, it, jest } from '@jest/globals';

import {
  HELPFUL_CHIPS,
  REPORT_REASONS,
  ACTIVITY_TYPES,
  COMMON_DID_CHIPS,
  DID_CHIPS_BY_GENRE,
  EMOTION_CHIPS,
  GENRES,
  SITUATION_CHIPS_BY_GENRE,
  activityTypeOptions,
  didChipsFor,
} from './choices';

// (앱 tsconfig 에 node 타입이 없어 fs·path 는 jest 로 꺼낸다. jest 는 mobile/ 에서 돈다)
import { HELPFUL_TEXT_MAX, QA_ANSWER_MAX, QA_ANSWER_MIN, QA_DAILY_MAX, QA_PER_CARD_MAX, QA_QUESTION_MAX, QA_QUESTION_MIN, REPORT_NOTE_MAX } from './limits';

const fs = jest.requireActual<{ readFileSync: (path: string, encoding: 'utf8') => string }>('fs');
const path = jest.requireActual<{ resolve: (...parts: string[]) => string }>('path');
const read = (...parts: string[]) => fs.readFileSync(path.resolve('..', ...parts), 'utf8');
const quoted = (text: string) => [...text.matchAll(/'([^']+)'/g)].map((m) => m[1]);

describe('DB 와 같은 글자', () => {
  const sql = read('db', '000_soyun_record.sql');
  it('분야 9개·유형 7개 = experience.genre·type check', () => {
    expect([...GENRES].sort()).toEqual(quoted(/genre\s+text not null check \(genre in \(([\s\S]*?)\)\)/.exec(sql)![1]).sort());
    expect([...ACTIVITY_TYPES].sort()).toEqual(quoted(/\n {2}type\s+text check \(type in \(([\s\S]*?)\)\)/.exec(sql)![1]).sort());
  });

  it("유형 '기타'는 DB 가 받을 때까지 숨김 (B-05)", () => {
    expect(activityTypeOptions()).toEqual(ACTIVITY_TYPES);
    expect(activityTypeOptions(true)).toEqual([...ACTIVITY_TYPES, '기타']);
  });

  it('칩 표의 분야 이름이 분야 목록과 정확히 같음', () => {
    expect(Object.keys(DID_CHIPS_BY_GENRE).sort()).toEqual([...GENRES].sort());
    expect(Object.keys(SITUATION_CHIPS_BY_GENRE).sort()).toEqual([...GENRES].sort());
  });
});

describe('칩 이름 규칙', () => {
  const all = [...COMMON_DID_CHIPS, ...Object.values(DID_CHIPS_BY_GENRE).flat(), ...Object.values(SITUATION_CHIPS_BY_GENRE).flat(), ...EMOTION_CHIPS];
  it("'/' 는 구분자라 칩 안에 없음, 가운뎃점은 U+00B7 만, 앞뒤 공백 없음", () => {
    for (const c of all) {
      expect(c).not.toContain('/');
      expect(c).not.toMatch(/[•∙ㆍ・]/);
      expect(c).toBe(c.trim());
    }
  });

  it('한 분야 안에서 칩이 겹치지 않음 (공통 + 분야별)', () => {
    for (const g of GENRES) {
      const list = didChipsFor(g);
      expect(new Set(list).size).toBe(list.length);
    }
    expect(didChipsFor('기타')).toEqual([...COMMON_DID_CHIPS]);
  });
});

describe('서버와 같은 칩 글자', () => {
  it('질문 생성이 쓰는 상황 칩(server/app/constants.py QUESTION_DECISION_CHIPS)이 상황 목록에 다 있음', () => {
    const py = read('server', 'app', 'constants.py');
    const serverChips = [...(/QUESTION_DECISION_CHIPS = \(([^)]*)\)/.exec(py)![1].matchAll(/"([^"]+)"/g))].map((m) => m[1]);
    const situations = Object.values(SITUATION_CHIPS_BY_GENRE).flat();
    expect(serverChips.length).toBeGreaterThan(0);
    for (const c of serverChips) expect(situations).toContain(c);
  });

  it('Q&A 글자·숫자가 서버 constants.py 와 같음 (도움이 된 이유 5·신고 사유 4·글자 수)', () => {
    const py = read('server', 'app', 'constants.py');
    const tuple = (name: string) => [...(new RegExp(`${name} = \\(([\\s\\S]*?)\\)\\n`).exec(py)![1].matchAll(/"([^"]+)"/g))].map((m) => m[1]);
    const num = (name: string) => Number(new RegExp(`${name} = (\\d+)`).exec(py)![1]);
    expect([...HELPFUL_CHIPS]).toEqual(tuple('HELPFUL_CHIPS'));
    expect([...REPORT_REASONS]).toEqual(tuple('REPORT_REASONS'));
    expect([QA_QUESTION_MIN, QA_QUESTION_MAX, QA_ANSWER_MIN, QA_ANSWER_MAX, HELPFUL_TEXT_MAX, REPORT_NOTE_MAX, QA_DAILY_MAX, QA_PER_CARD_MAX]).toEqual(
      ['QA_QUESTION_MIN', 'QA_QUESTION_MAX', 'QA_ANSWER_MIN', 'QA_ANSWER_MAX', 'HELPFUL_TEXT_MAX', 'REPORT_NOTE_MAX', 'QA_DAILY_MAX', 'QA_PER_CARD_MAX'].map(num),
    );
  });
});
