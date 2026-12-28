// 💰 카운터 (12/27): Claude 를 부를 수 있는 서버 주소만 셈
import { describe, expect, it } from '@jest/globals';

import { costLabelFor } from './costMeter';

describe('costLabelFor', () => {
  it('관련 경험·다시 만들기·다시 시도·분석만, /team 경로가 붙어도', () => {
    expect(costLabelFor('POST', 'https://x.ngrok-free.dev/team/v1/related')).toBe('POST /v1/related');
    expect(costLabelFor('POST', 'https://api.example.com/v1/questions/regenerate')).toBe('POST /v1/questions/regenerate');
    expect(costLabelFor('POST', 'https://api.example.com/v1/analysis')).toBe('POST /v1/analysis');
    expect(costLabelFor('POST', 'https://api.example.com/v1/analysis/criteria/retry')).toBe('POST /v1/analysis/criteria/retry');
    expect(costLabelFor('POST', 'https://api.example.com/v1/analysis/feedback')).toBeNull();
    expect(costLabelFor('POST', 'https://api.example.com/v1/analysis/criteria/feedback')).toBeNull();
    for (const free of ['/v1/cards', '/v1/cards/abc', '/v1/publish/preview', '/v1/activities/search?q=a', '/v1/health', '/v1/questions/q1/answer']) {
      expect(costLabelFor('GET', `https://api.example.com${free}`)).toBeNull();
    }
  });
});
