import { View } from 'react-native';

import { BlockCard, GenreBadge, SlideButtons, StatusBadge, VisibilityBadge } from '@/components';
import { primitive } from '@/theme';

import { Group, LONG, noop } from './Group';

const badges = <><StatusBadge value="in_progress" /><VisibilityBadge value="anonymous" /><GenreBadge value="개발·IT" /></>;
const all = { badges, metadata: '2026.09 ~ 현재 · 조장', questionCount: 4, onPress: noop, onMenu: noop, onPressQuestions: noop };

export function BlockSection() {
  return (
    <>
      <Group title="block-modal-list" note="피그마 146:2204 · Saved / Draft / 밀었을 때 버튼">
        <BlockCard title="[Title]" {...all} />
        <BlockCard title="[Title]" draft onPress={noop} />
        <SlideButtons onPress={noop} />
      </Group>
      <Group title="block-modal-3d" note="피그마 140:4296 · Saved / Draft">
        <View style={{ gap: primitive.spacing[7], paddingTop: primitive.spacing[6] }}>
          <BlockCard layout="floating" title="[Title]" approved {...all} />
          <BlockCard layout="floating" title="[Title]" approved draft {...all} />
        </View>
      </Group>
      <Group title="긴 글자">
        <BlockCard title={LONG} approved {...all} />
        <BlockCard title={LONG} draft onPress={noop} />
      </Group>
    </>
  );
}
