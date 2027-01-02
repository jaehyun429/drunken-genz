import { expect, test } from '@jest/globals';

import { TEAM_BUILD } from './teamBuild';

test('레포에는 팀 빌드 표시가 비어 있다 (빌드 스크립트가 되돌리지 못한 채 커밋되는 것을 막음)', () => {
  expect(TEAM_BUILD).toBeNull();
});
