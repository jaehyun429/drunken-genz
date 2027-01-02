// 고른 것·속성을 배지로 한 줄에 (분야·역할·기간처럼 못 누르는 것). 빈 값은 빼고, 다 비면 안 보임
import { Stack } from '../Layout/Stack';
import { Txt } from '../Layout/Txt';
import { Badge } from './Badge';

export function TagRow({ title, tags }: { title?: string; tags: readonly string[] }) {
  const shown = tags.filter(Boolean);
  if (!shown.length) return null;
  return (
    <Stack gap={2}>
      {title ? <Txt variant="detailB" color="secondary">{title}</Txt> : null}
      <Stack row wrap gap={1}>
        {shown.map((t) => (
          <Badge key={t} label={t} type="weak" />
        ))}
      </Stack>
    </Stack>
  );
}
