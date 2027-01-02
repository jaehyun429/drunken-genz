// 홈 분석 카드 view (HOME-01). 로직은 useAnalysisCard — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { Pressable, Text } from 'react-native';

import { Box, Hint, LinkText, WIRE } from '@/ui/wire';

import { useAnalysisCard } from '../useAnalysisCard';

export function AnalysisCard() {
  const { state, open, retry } = useAnalysisCard();
  if (state.kind === 'loading') return <Box><Text style={{ color: WIRE.sub }}>분석 불러오는 중…</Text></Box>;
  if (state.kind === 'error')
    return (
      <Box>
        <Hint>분석을 못 불러왔어요</Hint>
        <LinkText title="다시 시도" onPress={retry} />
      </Box>
    );
  if (state.kind === 'locked')
    return (
      <Box soft>
        <Text style={{ fontWeight: '700', color: WIRE.ink }}>🔒 분석</Text>
        <Text style={{ color: WIRE.sub }}>기록 {state.need}개를 더 남기면 열려요 (지금 {state.recordCount}개)</Text>
      </Box>
    );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="분석 보러 가기" onPress={open}>
      <Box>
        <Text style={{ fontWeight: '700', color: WIRE.ink }}>분석</Text>
        {state.line ? <Text style={{ color: WIRE.ink }}>“{state.line}”</Text> : null}
        {state.reaskCount ? <Text style={{ fontSize: 13, color: '#5B78B5' }}>다시 확인할 패턴이 {state.reaskCount}개 있어요</Text> : null}
        <Text style={{ color: WIRE.sub }}>분석 보러 가기 ›</Text>
      </Box>
    </Pressable>
  );
}
