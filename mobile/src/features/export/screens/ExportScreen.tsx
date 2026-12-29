// /export — 내보내기 view (EXP-DT, modal). 로직은 useExport. 디자인 오면 이 파일만 (명세는 오른쪽 미리보기 — 폰은 아래에)
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Chip, ChipWrap, Hint, LinkText, ScreenHeader, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { useExport } from '../useExport';

export function ExportScreen() {
  const a = useExport();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="내보내기" onBack={a.close} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.loadError ? (
          <Box>
            <Hint>{a.loadError}</Hint>
            <LinkText title="다시 시도" onPress={a.retryLoad} />
          </Box>
        ) : null}
        {!a.loading && !a.loadError ? (
          <>
            <SubLabel>분야</SubLabel>
            <ChipWrap>
              <Chip label="전체" selected={!a.genre} onPress={() => a.setGenre(null)} />
              {a.genres.map((g) => (
                <Chip key={g} label={g} selected={a.genre === g} onPress={() => a.setGenre(a.genre === g ? null : g)} />
              ))}
            </ChipWrap>
            <SubLabel>시작한 해</SubLabel>
            <ChipWrap>
              <Chip label="전체" selected={!a.year} onPress={() => a.setYear(null)} />
              {a.years.map((y) => (
                <Chip key={y} label={y} selected={a.year === y} onPress={() => a.setYear(a.year === y ? null : y)} />
              ))}
            </ChipWrap>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <SubLabel>기록 {a.pickedCount}개 고름</SubLabel>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <LinkText title="보이는 것 모두" onPress={a.pickAllShown} />
                <LinkText title="비우기" onPress={a.clearPicked} />
              </View>
            </View>
            {!a.rows.length ? <Text style={{ color: WIRE.sub }}>기록이 없어요</Text> : null}
            {a.rows.map((r) => (
              <Pressable key={r.id} accessibilityRole="checkbox" accessibilityState={{ checked: r.picked }} onPress={() => a.toggle(r.id)} style={{ flexDirection: 'row', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: WIRE.line }}>
                <Text style={{ color: WIRE.ink }}>{r.picked ? '☑' : '☐'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: WIRE.ink }}>{r.name}</Text>
                  <Text style={{ fontSize: 12, color: WIRE.sub }}>{r.sub}</Text>
                </View>
              </Pressable>
            ))}
            <SubLabel>포함할 내용</SubLabel>
            <ChipWrap>
              {a.parts.map((p) => (
                <Chip key={p.key} label={p.ready ? p.label : `${p.label} (${p.note})`} selected={p.on} disabled={!p.ready} onPress={() => a.togglePart(p.key)} />
              ))}
            </ChipWrap>
            {a.analysisMissing ? (
              <Box soft>
                <Text style={{ color: WIRE.ink }}>저장된 분석이 없어요. 분석을 먼저 열어 주세요 (없으면 이 칸은 빼고 만들어요)</Text>
                <LinkText title="분석 열기 ›" onPress={a.openAnalysis} />
              </Box>
            ) : null}
            {a.analysisError ? <Hint>분석 문장을 못 읽었어요: {a.analysisError}</Hint> : null}
            {a.error ? (
              <Box>
                <Hint>만들지 못했어요: {a.error}</Hint>
                <Text style={{ fontSize: 12, color: WIRE.sub }}>아래 버튼으로 다시 시도해 주세요</Text>
              </Box>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <WireButton title={a.busy === 'text' ? '만드는 중…' : '텍스트로 보내기'} kind="secondary" onPress={a.shareText} disabled={!a.canExport} />
              <WireButton title={a.busy === 'pdf' ? '만드는 중…' : 'PDF 만들기'} onPress={a.makePdf} disabled={!a.canExport} />
            </View>
            {a.preview ? (
              <Box soft>
                <SubLabel>미리보기</SubLabel>
                <Text style={{ fontSize: 12, color: WIRE.ink }}>{a.preview}</Text>
              </Box>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
