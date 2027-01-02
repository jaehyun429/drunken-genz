import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { TeamBuildLabel } from './TeamBuildLabel';

const mockBuild: { TEAM_BUILD: string | null } = { TEAM_BUILD: null };
jest.mock('@/constants/teamBuild', () => ({ get TEAM_BUILD() { return mockBuild.TEAM_BUILD; } }));

test('팀 빌드면 날짜와 커밋을 보여준다', async () => {
  mockBuild.TEAM_BUILD = '2027-01-02 · abc1234';
  await render(<TeamBuildLabel />);
  expect(screen.getByText('팀 테스트 빌드 · 2027-01-02 · abc1234')).toBeTruthy();
});

test('배포·개발 빌드에는 아무것도 안 보인다', async () => {
  mockBuild.TEAM_BUILD = null;
  await render(<TeamBuildLabel />);
  expect(screen.queryByText(/팀 테스트 빌드/)).toBeNull();
});
