// 3D ↔ 리스트 전환 (피그마 ARC-①). 아이콘은 P3 에서 교체 — 지금은 글자
import { Pressable, Text, View } from 'react-native';

export type ArchiveView = 'block' | 'list'; // ROUTING 4.2 의 ?view=
const OPTIONS: { key: ArchiveView; label: string }[] = [
  { key: 'block', label: '3D' },
  { key: 'list', label: '리스트' },
];

export function ViewToggle({ view, onChange }: { view: ArchiveView; onChange: (view: ArchiveView) => void }) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignSelf: 'flex-end', backgroundColor: '#F8F8F8', borderRadius: 24, padding: 5, boxShadow: '0 2px 6px rgba(40, 50, 80, 0.25)' }}>
      {OPTIONS.map(({ key, label }) => (
        <Pressable
          key={key} accessibilityRole="tab" accessibilityLabel={`${label}로 보기`} accessibilityState={{ selected: key === view }} onPress={() => onChange(key)}
          style={{ minWidth: 48, alignItems: 'center', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: key === view ? '#6680B9' : 'transparent' }}
        >
          <Text style={{ fontSize: 13, fontWeight: '600', color: key === view ? 'white' : '#777777' }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
