// 팀 테스트 빌드에만 보이는 표시 (시작 화면 · 설정). 제보할 때 어느 빌드인지 적는 데 씀 (docs/팀_테스트.md 6장)
import { Txt } from '@/components';
import { TEAM_BUILD } from '@/constants/teamBuild';

export function TeamBuildLabel() {
  if (!TEAM_BUILD) return null;
  return <Txt variant="detailM" color="secondary" selectable>팀 테스트 빌드 · {TEAM_BUILD}</Txt>;
}
