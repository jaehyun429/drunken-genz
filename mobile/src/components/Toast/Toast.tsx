// 토스트 (피그마 Toast 105:317) — "Info 는 칩 선택 제한, Success 는 짧은 완료 피드백. 하단 CTA 위에 배치. 안내 3초, 액션 포함 5초"
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { primitive, token, typography } from '@/theme';

import { Icon, type IconName } from '../Icon/Icon';
import { touchSlop } from '../touch';

const { spacing, radius } = primitive;
const SHOW_MS = 3000;
const SHOW_WITH_ACTION_MS = 5000;

export type ToastProps = {
  type?: 'info' | 'success';
  message: string;
  /** info 일 때 앞 아이콘 (success 는 늘 ✓) */
  icon?: IconName;
  /** 설명에만 있고 그림은 없는 종류(Action) → 밑줄 글자로 임시 (M-16) */
  action?: { label: string; onPress: () => void };
};

export function Toast({ type = 'info', message, icon, action }: ToastProps) {
  const mark = type === 'success' ? 'check' : icon;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        alignSelf: 'center',
        maxWidth: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[1],
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
        borderRadius: radius.full,
        backgroundColor: type === 'success' ? token.toast.backgroundBlue : token.toast.background,
      }}>
      {mark ? <Icon name={mark} color={token.icon.contrast} /> : null}
      <Text style={[typography.textFont.bodyM, { flexShrink: 1, color: token.text.contrast }]}>{message}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={touchSlop(typography.textFont.bodyB.lineHeight)} style={{ marginLeft: spacing[2] }}>
          <Text style={[typography.textFont.bodyB, { color: token.text.contrast, textDecorationLine: 'underline' }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** 보였다가 저절로 사라지는 토스트 하나. 새로 띄우면 앞의 것을 바꾸고 시간을 다시 잰다 */
export function useToast() {
  const [toast, setToast] = useState<ToastProps | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);
  const show = useCallback(
    (next: ToastProps) => {
      hide();
      setToast(next);
      timer.current = setTimeout(hide, next.action ? SHOW_WITH_ACTION_MS : SHOW_MS);
    },
    [hide],
  );
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return { toast, show, hide };
}
