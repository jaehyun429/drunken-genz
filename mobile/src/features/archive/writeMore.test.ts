// 더 적어보기 답 (결정표 4, B-16): 내 기록 상세에만 나오고 공개 쪽 응답에는 없음
import { describe, expect, it, jest } from '@jest/globals';

import { answeredWriteMore } from './writeMore';

const fs = jest.requireActual<{ readFileSync: (path: string, encoding: 'utf8') => string }>('fs');

describe('더 적어보기 답', () => {
  it('답을 쓴 write_more 만', () => {
    expect(
      answeredWriteMore([
        { id: '1', type: 'write_more', text: '왜 골랐나요?', answer: ' 재밌어 보여서 ' },
        { id: '2', type: 'write_more', text: '안 쓴 질문', answer: null },
        { id: '3', type: 'write_more', text: '빈 답', answer: '  ' },
        { id: '4', type: 'try_next', text: '해볼 것', answer: '다른 종류' },
      ]),
    ).toEqual([{ id: '1', text: '왜 골랐나요?', answer: '재밌어 보여서' }]);
  });

  it('서버 공개 스냅샷·카드에는 답 칸이 없음 (생기면 이 테스트가 깨짐)', () => {
    for (const file of ['publish/snapshot.py', 'cards/public.py']) {
      const py = fs.readFileSync(`../server/app/${file}`, 'utf8');
      expect(py).not.toMatch(/write_more|question\.answer/);
    }
  });
});
