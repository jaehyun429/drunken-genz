// 제목이 붙은 묶음 (기록 단계의 질문 하나, 상세의 한 덩어리). 피그마에 원본 부품은 없음 — 글자 토큰으로 (M-15)
import type { ReactNode } from 'react';

import { Stack, type Space } from './Stack';
import { Txt } from './Txt';

export function Section({ title, required, help, gap = 2, children }: { title: string; required?: boolean; help?: string; gap?: Space; children?: ReactNode }) {
  return (
    <Stack gap={gap}>
      <Stack gap={1}>
        <Txt variant="heading4B" accessibilityRole="header" accessibilityLabel={required ? `${title}, 필수` : title}>
          {title}
          {required ? <Txt variant="heading4B" color="error"> *</Txt> : null}
        </Txt>
        {help ? <Txt variant="detailM" color="secondary">{help}</Txt> : null}
      </Stack>
      {children}
    </Stack>
  );
}

/** 이름 + 값들 한 줄로 ("주로 한 일 / 포스터 제작 · 일정 관리"). 값이 없으면 안 보임 */
export function LabeledText({ label, values }: { label: string; values: readonly (string | null | undefined | false)[] }) {
  const shown = values.filter(Boolean);
  if (!shown.length) return null;
  return (
    <Stack gap={1}>
      <Txt variant="detailB" color="secondary">{label}</Txt>
      <Txt>{shown.join(' · ')}</Txt>
    </Stack>
  );
}
