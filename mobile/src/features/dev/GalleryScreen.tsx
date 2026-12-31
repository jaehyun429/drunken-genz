// 부품 모아보기 /dev/gallery (ROADMAP P3-T3, 개발 빌드에서만 — app/dev/_layout.tsx 가 막음)
// 새 부품(@/components)·옛 부품(src/ui/wire.tsx)·토큰(@/theme)을 상태별로. 새 부품 하나만 열기: drunkengenz://dev/gallery?part=button
// 부품을 새로 만들면 여기부터 바꿔 보고 docs/design/부품_대조.md 에 적는다
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { effect, pending, primitive, token, typography } from '@/theme';
import {
  Box, Chip, ChipWrap, Field, Hint, LinkText, Panel, RadioRow, ScreenHeader, Section, Sheet, SubLabel, TagBar, Toast, TypeTag, WireButton,
} from '@/ui/wire';

import { BlockSection } from './gallery/BlockSection';
import { ButtonSection } from './gallery/ButtonSection';
import { BadgeSection, CardSection } from './gallery/CardSection';
import { ChipSection } from './gallery/ChipSection';
import { FieldSection } from './gallery/FieldSection';
import { Group, LONG, noop } from './gallery/Group';
import { HeaderSection } from './gallery/HeaderSection';
import { LayoutSection } from './gallery/LayoutSection';
import { OverlaySection, ToastSection } from './gallery/OverlaySection';
import { SelectionSection } from './gallery/SelectionSection';
import { IconSection, StateSection } from './gallery/StateSection';

const { spacing, radius } = primitive;

// 새 부품 (P3-T4 순서대로)
const PARTS = [
  { key: 'button', label: '버튼', Section: ButtonSection },
  { key: 'chip', label: '칩', Section: ChipSection },
  { key: 'field', label: '입력칸', Section: FieldSection },
  { key: 'select', label: '체크·토글', Section: SelectionSection },
  { key: 'badge', label: '배지', Section: BadgeSection },
  { key: 'card', label: '카드', Section: CardSection },
  { key: 'header', label: '머리·탭바', Section: HeaderSection },
  { key: 'block', label: '블록 카드', Section: BlockSection },
  { key: 'overlay', label: '시트·확인 창', Section: OverlaySection },
  { key: 'toast', label: '토스트', Section: ToastSection },
  { key: 'state', label: '빈 상태·로딩', Section: StateSection },
  { key: 'layout', label: '단계·줄·묶음', Section: LayoutSection },
  { key: 'icon', label: '아이콘', Section: IconSection },
] as const;

const TABS = [
  { key: 'new', label: '새 부품' },
  { key: 'parts', label: '옛 부품' },
  { key: 'color', label: '색' },
  { key: 'type', label: '글자' },
  { key: 'space', label: '간격·그림자' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export function GalleryScreen() {
  const [tab, setTab] = useState<TabKey>('new');
  const { part: asked } = useLocalSearchParams<{ part?: string }>();
  const part = PARTS.find((p) => p.key === asked) ?? PARTS[0];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: token.surface.primary }}>
      <ScreenHeader title="부품 모아보기" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={{ paddingHorizontal: spacing[4] }}>
        <ChipWrap>
          {TABS.map(({ key, label }) => (
            <Chip key={key} label={label} selected={key === tab} onPress={() => setTab(key)} />
          ))}
        </ChipWrap>
        {tab === 'new' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing[2], paddingTop: spacing[2] }}>
            {PARTS.map(({ key, label }) => (
              <Chip key={key} label={label} selected={key === part.key} onPress={() => router.setParams({ part: key })} />
            ))}
          </ScrollView>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing[4], gap: spacing[6] }} keyboardShouldPersistTaps="handled">
        {tab === 'new' ? <part.Section /> : null}
        {tab === 'parts' ? <Parts /> : null}
        {tab === 'color' ? <Colors /> : null}
        {tab === 'type' ? <Typography /> : null}
        {tab === 'space' ? <SpaceAndShadow /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------- 옛 부품 (화면을 새 부품으로 다 바꾸면 지움) ----------
function Parts() {
  const [chips, setChips] = useState<string[]>(['고름']);
  const [radio, setRadio] = useState('a');
  const [text, setText] = useState('');
  const [toastKey, setToastKey] = useState(0);
  const [sheet, setSheet] = useState(false);
  const toggle = (label: string) => setChips((now) => (now.includes(label) ? now.filter((c) => c !== label) : [...now, label]));
  return (
    <>
      <Group title="1. 버튼 WireButton · LinkText" note="기본 / 보조 / 비활성">
        <View style={{ flexDirection: 'row', gap: spacing[2] }}>
          <WireButton title="다음" onPress={noop} />
          <WireButton title="건너뛰기" kind="secondary" onPress={noop} />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing[2] }}>
          <WireButton title="다음" disabled onPress={noop} />
          <WireButton title="건너뛰기" kind="secondary" disabled onPress={noop} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          <WireButton title={LONG} onPress={noop} />
        </View>
        <LinkText title="관련 경험 더보기 ›" onPress={noop} />
        <LinkText title="관련 경험 더보기 › (비활성)" disabled onPress={noop} />
      </Group>
      <Group title="2. 칩 Chip · TypeTag · TagBar" note="눌러서 고름 / 안 고름, 비활성, 긴 글자">
        <ChipWrap>
          {['고름', '안 고름', LONG].map((label) => (
            <Chip key={label} label={label} selected={chips.includes(label)} onPress={() => toggle(label)} />
          ))}
          <Chip label="비활성" disabled onPress={noop} />
          <Chip label="고름 + 비활성" selected disabled onPress={noop} />
        </ChipWrap>
        <TypeTag label="해볼 것" />
        <TagBar title="지금까지 고른 것" tags={['개발·IT', '프론트엔드 담당', LONG]} />
      </Group>
      <Group title="3. 입력칸 Field · Section" note="빈 칸 / 글자 / 틀림 / 못 고침 / 여러 줄">
        <Section title="활동 이름" required help="2~40자">
          <Field value={text} onChangeText={setText} placeholder="예: 축제 부스 운영" />
        </Section>
        <Field value={LONG} onChangeText={noop} />
        <Field value="틀린 값" invalid onChangeText={noop} />
        <Hint>끝나는 달이 시작보다 빨라요</Hint>
        <Field value="진행 중" editable={false} />
        <Field value={LONG} multiline onChangeText={noop} />
        <SubLabel>작은 설명 글자</SubLabel>
      </Group>
      <Group title="4. 카드·상자 Box · Panel · RadioRow">
        <Box>
          <Text>테두리 상자</Text>
        </Box>
        <Box soft>
          <Text>옅은 상자 (soft)</Text>
        </Box>
        <Panel>
          <Text>{LONG}</Text>
        </Panel>
        <RadioRow title="내 기록과 연결하기" sub="고른 줄" selected={radio === 'a'} onPress={() => setRadio('a')} />
        <RadioRow title={LONG} selected={radio === 'b'} onPress={() => setRadio('b')} />
      </Group>
      <Group title="5. 시트 Sheet" note="확인 창은 아직 폰 기본 창 (src/navigation/confirm.ts)">
        <View style={{ flexDirection: 'row' }}>
          <WireButton title="시트 열기" kind="secondary" onPress={() => setSheet(true)} />
        </View>
        <Sheet visible={sheet} onClose={() => setSheet(false)} title="담아뒀어요">
          <Text>{LONG}</Text>
          <View style={{ flexDirection: 'row' }}>
            <WireButton title="닫기" onPress={() => setSheet(false)} />
          </View>
        </Sheet>
      </Group>
      <Group title="6. 토스트 Toast">
        <View style={{ flexDirection: 'row' }}>
          <WireButton title="토스트 띄우기" kind="secondary" onPress={() => setToastKey((k) => k + 1)} />
        </View>
        <Toast text="3개까지 고를 수 있어요" showKey={toastKey} />
      </Group>
      <Group title="7. 화면 머리 ScreenHeader">
        <ScreenHeader title="제목만" />
        <ScreenHeader title={LONG} onBack={noop} right={<LinkText title="신고" onPress={noop} />} />
      </Group>
      <Group title="아직 부품이 없는 것" note="빈 상태 · 로딩 · 볼 수 없는 글 · 확인 창 · 탭바 · 아이콘 — docs/design/부품_대조.md" />
    </>
  );
}

// ---------- 토큰 ----------
// 중첩 객체 → [이름, 값] 줄
function rows(value: object, prefix = ''): [string, string | number][] {
  return Object.entries(value).flatMap(([key, v]: [string, unknown]) => {
    const name = prefix ? `${prefix}.${key}` : key;
    return typeof v === 'object' && v !== null ? rows(v, name) : [[name, v as string | number] as [string, string | number]];
  });
}

function Swatches({ colors }: { colors: object }) {
  return (
    <>
      {rows(colors).map(([name, value]) => (
        <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
          {typeof value === 'string' ? (
            <View style={{ width: 40, height: 40, borderRadius: radius[1], backgroundColor: value, borderWidth: token.border.default.weight, borderColor: token.border.default.color }} />
          ) : null}
          <Text style={[typography.textFont.bodyM, { flex: 1, color: token.text.primary }]}>{name}</Text>
          <Text style={[typography.textFont.detailM, { color: token.text.secondary }]}>{value}</Text>
        </View>
      ))}
    </>
  );
}

function Colors() {
  return (
    <>
      <Group title="용도 token" note="화면·부품은 이쪽을 먼저 쓴다">
        <Swatches colors={token} />
      </Group>
      <Group title="임시 pending" note="피그마에 아직 없는 용도 — TODO(디자인) M-09">
        <Swatches colors={pending} />
      </Group>
      <Group title="원재료 primitive.color">
        <Swatches colors={primitive.color} />
      </Group>
    </>
  );
}

function Typography() {
  return (
    <>
      {Object.entries(typography).map(([group, styles]) => (
        <Group key={group} title={group}>
          {Object.entries(styles).map(([name, style]) => (
            <View key={name}>
              <Text style={[typography.textFont.detailM, { color: token.text.secondary }]}>{`${name} · ${style.fontFamily} ${style.fontSize}/${style.lineHeight}`}</Text>
              <Text style={[style, { color: token.text.primary }]}>그때 이랬다면 어땠을까? Aa 123</Text>
            </View>
          ))}
        </Group>
      ))}
      <Group title="글꼴 비교" note="아래 세 줄의 모양이 서로 달라야 SUIT 가 들어온 것">
        <Text style={{ ...typography.textFont.heading3M, fontFamily: undefined }}>기본 글꼴 — 두더지 두디</Text>
        <Text style={typography.textFont.heading3M}>SUIT Medium — 두더지 두디</Text>
        <Text style={typography.textFont.heading3B}>SUIT Bold — 두더지 두디</Text>
      </Group>
    </>
  );
}

function SpaceAndShadow() {
  return (
    <>
      <Group title="간격 primitive.spacing" note="6·7 은 피그마 두 곳에서 다름 — TODO(디자인) M-07">
        {rows(spacing).map(([name, value]) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
            <Text style={[typography.textFont.bodyM, { width: 80, color: token.text.primary }]}>{`${name} · ${value}`}</Text>
            <View style={{ width: Number(value), height: 16, backgroundColor: token.button.primary }} />
          </View>
        ))}
      </Group>
      <Group title="모서리 primitive.radius">
        <View style={{ flexDirection: 'row', gap: spacing[3] }}>
          {rows(radius).map(([name, value]) => (
            <View key={name} style={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: Number(value), backgroundColor: primitive.color.blue[100] }}>
              <Text style={[typography.textFont.detailB, { color: token.text.primary }]}>{`${name} · ${value}`}</Text>
            </View>
          ))}
        </View>
      </Group>
      <Group title="그림자 effect.elevation" note="안드로이드 9 이상에서만 보임 (RN boxShadow)">
        <View style={{ flexDirection: 'row', gap: spacing[6], padding: spacing[3] }}>
          {Object.entries(effect.elevation).map(([name, shadow]) => (
            <View key={name} style={[shadow, { width: 96, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: radius[2], backgroundColor: token.card.background }]}>
              <Text style={[typography.textFont.detailB, { color: token.text.primary }]}>{name}</Text>
            </View>
          ))}
        </View>
      </Group>
    </>
  );
}
