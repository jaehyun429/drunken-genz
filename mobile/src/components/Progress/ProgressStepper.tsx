// 진행 단계 (피그마 Progress Stepper 120:381) — "기록하기의 7단계 진행 표시"
import { View } from 'react-native';

import { primitive, token } from '@/theme';

import { Stack } from '../Layout/Stack';
import { Txt } from '../Layout/Txt';

const BAR = 6;

export function ProgressStepper({ label, step, total = 7 }: { label: string; step: number; total?: number }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`${label}, ${total}단계 중 ${step}단계`} accessibilityValue={{ min: 1, max: total, now: step }}>
      <Stack gap={2}>
        <Stack row justify="space-between">
          <Txt variant="bodyB">{label}</Txt>
          <Txt variant="detailM">{`${step} / ${total}`}</Txt>
        </Stack>
        <Stack row gap={1}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} testID={i < step ? 'step-done' : 'step-left'} style={{ flex: 1, height: BAR, borderRadius: primitive.radius.full, backgroundColor: i < step ? token.button.primary : token.border.default.color }} />
          ))}
        </Stack>
      </Stack>
    </View>
  );
}
