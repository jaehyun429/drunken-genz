// 내 경험의 상태·공개 범위·분야 배지 (피그마 150:608·150:627·150:646) — 보관소 카드·경험 상세 같이
import { Badge, GenreBadge, StatusBadge, VisibilityBadge } from '@/components';
import type { MyExperience } from '@/models';

export function ExperienceBadges({ e, more = false }: { e: MyExperience; more?: boolean }) {
  return (
    <>
      <StatusBadge value={e.status === 'in_progress' ? 'in_progress' : 'done'} />
      <VisibilityBadge value={e.visibility} />
      <GenreBadge value={e.genre} />
      {more && e.type ? <Badge label={e.type} type="weak" /> : null}
      {more && e.pinned ? <Badge label="고정" type="weak" color="red" /> : null}
    </>
  );
}
