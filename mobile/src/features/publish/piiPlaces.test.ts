// 연락처 걸린 곳 (결정표 6)
import { describe, expect, it } from '@jest/globals';

import { piiPlaces } from './piiPlaces';

const e = { activityName: '축제', role: '부스', place: null, oneLiner: '문의 a@b.co', didNotes: { '현장 운영': '010-0000-0000 으로 연락' }, situationNotes: {} };

describe('연락처 걸린 곳', () => {
  it('칸 이름·종류·걸린 글, 같은 곳은 한 줄로', () => {
    expect(
      piiPlaces(
        [
          { field: 'one_liner', chip: null, pattern: 'email' },
          { field: 'one_liner', chip: null, pattern: 'sns' },
          { field: 'did_notes', chip: '현장 운영', pattern: 'phone' },
        ],
        e,
      ),
    ).toEqual([
      { key: 'one_liner|', place: '한 줄', kinds: ['이메일', 'SNS 아이디'], text: '문의 a@b.co' },
      { key: 'did_notes|현장 운영', place: '한 일 보강 (현장 운영)', kinds: ['전화번호'], text: '010-0000-0000 으로 연락' },
    ]);
  });

  it('모르는 칸·종류, 기록을 못 읽었을 때도 줄은 나옴', () => {
    expect(piiPlaces([{ field: 'new_field', chip: null, pattern: 'unknown' }])).toEqual([{ key: 'new_field|', place: 'new_field', kinds: ['연락처'], text: null }]);
  });
});
