// 켜고 끄기 (피그마 Toggle 116:2523) + 글자 있는 줄 (피그마 Switch 118:410 "켜기와 끄기가 즉시 적용되는 설정")
// 트랙 크기가 둘이 다름(Toggle 53 · Switch 44). 화면 시안엔 둘 다 안 쓰여서, 정식 구역에 있는 Toggle 을 기준으로 하고 줄 배치만 Switch 에서 가져옴 (M-15)
import { Pressable, Text, View } from 'react-native';

import { pending, primitive, token, typography } from '@/theme';

import { touchSlop } from '../touch';

const { spacing, radius } = primitive;
const TRACK = { width: 53, height: 28 };
const THUMB = 20;
const ROW = 48;

type Props = { value: boolean; onChange: (value: boolean) => void; disabled?: boolean };

function Track({ value, disabled }: { value: boolean; disabled: boolean }) {
  return (
    <View
      style={{
        ...TRACK,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: value ? 'flex-end' : 'flex-start',
        paddingHorizontal: spacing[1],
        borderRadius: radius.full,
        // TODO(디자인): M-16 비활성은 임시 (흐리게)
        opacity: disabled ? 0.4 : 1,
        backgroundColor: value ? pending.toggle.on : pending.toggle.off,
      }}>
      <View style={{ width: THUMB, height: THUMB, borderRadius: radius.full, backgroundColor: pending.toggle.thumb }} />
    </View>
  );
}

export function Toggle({ value, onChange, disabled = false, accessibilityLabel }: Props & { accessibilityLabel: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      hitSlop={touchSlop(TRACK.height)}
      style={{ alignSelf: 'center' }}>
      <Track value={value} disabled={disabled} />
    </Pressable>
  );
}

/** 글자 + 토글 한 줄. 줄 어디를 눌러도 바뀐다 */
export function ToggleRow({ label, sub, value, onChange, disabled = false }: Props & { label: string; sub?: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={sub ? `${label}, ${sub}` : label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={{ minHeight: ROW, flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
      <View style={{ flex: 1, gap: spacing.half }}>
        <Text style={[typography.textFont.bodyM, { color: disabled ? pending.disabled.text : token.text.primary }]}>{label}</Text>
        {sub ? <Text style={[typography.textFont.detailM, { color: disabled ? pending.disabled.text : token.text.secondary }]}>{sub}</Text> : null}
      </View>
      <Track value={value} disabled={disabled} />
    </Pressable>
  );
}
