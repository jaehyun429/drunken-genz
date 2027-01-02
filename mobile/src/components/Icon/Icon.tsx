// 아이콘 (피그마 Foundation "Icons" 90:1952, 24종 × 20·32). 원본 SVG 는 assets/icons/svg, 추가는 npm run icons:gen
// 아이콘만으로는 읽어 주지 않는다 — 누르는 곳(버튼 등)이 이름을 가진다
import { Image } from 'react-native';

import { token } from '@/theme';

import { ICONS } from './icons';

export type IconName = keyof typeof ICONS;
// 24 는 피그마 알림 버튼에서만 씀 (32 그림을 줄여서)
export type IconSize = 20 | 24 | 32;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function Icon({ name, size = 20, color = token.icon.primary }: { name: IconName; size?: IconSize; color?: string }) {
  return (
    <Image
      testID={`icon-${name}`}
      source={ICONS[name][size === 20 ? 20 : 32]}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      fadeDuration={0}
      style={{ width: size, height: size, tintColor: color }}
    />
  );
}
