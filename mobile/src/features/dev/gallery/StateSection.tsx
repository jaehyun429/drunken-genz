import { Text, View } from 'react-native';

import { ICON_NAMES, Icon, InlineNotice, Result, Skeleton, Unavailable } from '@/components';
import { primitive, token, typography } from '@/theme';

import { Group, LONG, noop } from './Group';

export function StateSection() {
  return (
    <>
      <Group title="Result" note="피그마 120:509 · Empty / Error">
        <Result title="아직 관련 경험이 없어요" description="질문을 담아두면 관련 경험이 생길 때 알려드릴게요." action={{ label: '질문 담기', onPress: noop }} />
        <Result type="error" title="검색에 실패했어요" description="연결을 확인한 뒤 다시 시도해 주세요." action={{ label: '다시 시도', onPress: noop }} />
      </Group>
      <Group title="Skeleton" note="피그마 120:499"><Skeleton /></Group>
      <Group title="Inline Notice" note="피그마 120:542">
        <InlineNotice icon="lock" text="공개 범위는 저장한 뒤 정해요. 기본은 나만 보기예요." />
        <InlineNotice text={LONG} />
      </Group>
      <Group title="Unavailable" note="임시 — 전용 시안 없음 (M-16)"><Unavailable onBack={noop} /></Group>
      <Group title="버튼 없음 · 다시 시도 중 · 긴 글자">
        <Result title={LONG} description={LONG} />
        <Result type="error" title="검색에 실패했어요" action={{ label: '다시 시도', onPress: noop, loading: true }} />
      </Group>
    </>
  );
}

export function IconSection() {
  return (
    <Group title="아이콘 24종" note="피그마 90:1952 · 20 / 32">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: primitive.spacing[3] }}>
        {ICON_NAMES.map((name) => (
          <View key={name} style={{ width: '25%', alignItems: 'center', gap: primitive.spacing[1] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: primitive.spacing[1] }}>
              <Icon name={name} />
              <Icon name={name} size={32} />
            </View>
            <Text style={[typography.textFont.detailM, { color: token.text.secondary }]}>{name}</Text>
          </View>
        ))}
      </View>
    </Group>
  );
}
