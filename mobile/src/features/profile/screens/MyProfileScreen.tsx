// /profile — 내 프로필 view (N5, PRF). 로직은 useMyProfileScreen. 디자인 오면 이 파일만
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Hint, LinkText, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { useMyProfileScreen } from '../useMyProfileScreen';

const STATE_LABEL = { public: '공개', private: '나만', empty: '' } as const;

export function MyProfileScreen() {
  const a = useMyProfileScreen();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
        <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700', color: WIRE.ink }}>
          프로필
        </Text>
        <LinkText title="설정" onPress={a.openSettings} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.loadError ? (
          <Box>
            <Hint>{a.loadError}</Hint>
            <LinkText title="다시 시도" onPress={a.retry} />
          </Box>
        ) : null}
        {!a.loading && !a.loadError ? (
          <>
            <Text style={{ fontSize: 20, fontWeight: '700', color: WIRE.ink }}>{a.nickname}</Text>
            <View style={{ gap: 6 }}>
              {a.fields.map((f) => (
                <View key={f.label} style={{ flexDirection: 'row', gap: 8 }}>
                  <Text style={{ width: 64, color: WIRE.sub }}>{f.label}</Text>
                  <Text style={{ flex: 1, color: f.value ? WIRE.ink : WIRE.sub }}>{f.value ?? '미입력'}</Text>
                  <Text style={{ fontSize: 12, color: WIRE.sub }}>{STATE_LABEL[f.state]}</Text>
                </View>
              ))}
              <Text style={{ fontSize: 12, color: WIRE.sub }}>받은 질문·답변 {a.qaShown ? '공개' : '나만'}</Text>
            </View>
            {!a.verified ? <Hint>학교 인증 전이라 프로필 공개는 아직 쓸 수 없어요. 기록은 익명으로 공개할 수 있어요</Hint> : null}
            {a.identifiable ? <Hint>학교·전공·학년을 다 보여주면 누군지 특정될 수 있어요</Hint> : null}
            <WireButton title="프로필 편집" kind="secondary" onPress={a.openEdit} />
            <SubLabel>프로필로 공개한 경험</SubLabel>
            {!a.profileCards.length ? <Text style={{ color: WIRE.sub }}>아직 없어요</Text> : null}
            {a.profileCards.map((c) => (
              <Pressable key={c.id} accessibilityRole="button" onPress={() => a.openCard(c.id)} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: WIRE.line }}>
                <Text style={{ color: WIRE.ink }}>{c.name} ›</Text>
              </Pressable>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
