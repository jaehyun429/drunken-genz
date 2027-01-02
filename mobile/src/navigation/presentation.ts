// ROUTING 4장 표시 방식 → expo-router(Stack) presentation 값. 레이아웃은 이 함수로만 옵션을 만든다
import type { ComponentProps } from 'react';
import type { Stack } from 'expo-router';

import { SCREENS, type Presentation, type ScreenKey } from './screens';

type StackOptions = NonNullable<ComponentProps<typeof Stack.Screen>['options']>;

const NATIVE: Record<Presentation, StackOptions> = {
  tab: {},
  push: { presentation: 'card' },
  modal: { presentation: 'modal' },
  full: { presentation: 'fullScreenModal' },
  // 반쯤 덮는 시트. 높이 단계는 디자인이 오면 바꾼다 (TODO(디자인))
  sheet: { presentation: 'formSheet', sheetAllowedDetents: [0.6, 1], sheetGrabberVisible: true },
  overlay: { presentation: 'transparentModal', animation: 'fade' },
};

export function optionsFor(key: ScreenKey): StackOptions {
  return NATIVE[SCREENS[key].presentation];
}
