// / — 홈 view (HOME-01, N6). 로직은 useHome. 디자인(P3)이 오면 이 파일만. 3D 블록 자리는 P5 (HomeLayout)
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnalysisCard } from '@/features/analysis/screens/AnalysisCard';
import { Box, Hint, LinkText, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { useHome } from '../useHome';

export function HomeScreen() {
  const h = useHome();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
        <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700', color: WIRE.ink }}>
          홈
        </Text>
        {/* 알림 아이콘은 홈에만 (CLAUDE.md 10장). 아이콘은 디자인 때 */}
        <Pressable accessibilityRole="button" accessibilityLabel={`알림${h.unreadCount ? `, 안 읽은 알림 ${h.unreadCount}개` : ''}`} onPress={h.openInbox} hitSlop={8}>
          <Text style={{ color: WIRE.ink }}>알림{h.unreadCount ? ` ● ${h.unreadCount}` : ''}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }}>
        {/* TODO(기획): 홈 알림 카드 "안 본 반응 1개" — 반응은 작성자에게 안 보여서 무엇을 띄울지 미정 (CLAUDE.md 16장) */}
        <WireButton title="기록하기" onPress={h.openRecord} />

        {/* 아직 빈 자리라 개발 빌드에서만 보임 (01/02). 3D 블록이 들어오면 늘 보이게 */}
        {__DEV__ ? (
          <View style={{ height: 120, borderWidth: 1, borderStyle: 'dashed', borderColor: WIRE.line, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: WIRE.sub }}>3D 블록 자리 (P5)</Text>
          </View>
        ) : null}

        <View style={{ gap: 8 }}>
          <SubLabel>이번 주 기록 {h.week.count ? `${h.week.count}일` : ''}</SubLabel>
          {h.week.error ? (
            <>
              <Hint>{h.week.error}</Hint>
              <LinkText title="다시 시도" onPress={h.week.retry} />
            </>
          ) : (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {h.week.days.map((d) => (
                <View key={d.label} accessibilityLabel={`${d.label}요일 ${d.done ? '기록함' : '기록 없음'}${d.today ? ', 오늘' : ''}`} style={{ alignItems: 'center', gap: 4 }}>
                  <Text style={{ fontSize: 12, color: d.today ? WIRE.ink : WIRE.sub, fontWeight: d.today ? '700' : '400' }}>{d.label}</Text>
                  <Text style={{ color: WIRE.ink }}>{h.week.loading ? '·' : d.done ? '●' : '○'}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {h.deferred.draft || h.deferred.activities.length ? (
          <View style={{ gap: 8 }}>
            <SubLabel>미뤄둔 경험</SubLabel>
            {h.deferred.draft ? (
              <Pressable accessibilityRole="button" onPress={h.openDraft}>
                <Box soft>
                  <Text style={{ color: WIRE.ink }}>쓰다 만 기록 · {h.deferred.draft.name}</Text>
                  <Text style={{ fontSize: 13, color: WIRE.sub }}>이어서 쓰기 ›</Text>
                </Box>
              </Pressable>
            ) : null}
            {h.deferred.activities.map((a) => (
              <Pressable key={a.id} accessibilityRole="button" onPress={() => h.openLogNew(a.id)}>
                <Box soft>
                  <Text style={{ color: WIRE.ink }}>{a.activityName}</Text>
                  <Text style={{ fontSize: 13, color: WIRE.sub }}>이번 주 기록을 아직 안 남겼어요 · 오늘 기록 ›</Text>
                </Box>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={{ gap: 8 }}>
          <SubLabel>질문</SubLabel>
          {h.questions.loading ? <Text style={{ color: WIRE.sub }}>불러오는 중…</Text> : null}
          {h.questions.error ? <Hint>{h.questions.error}</Hint> : null}
          {!h.questions.loading && !h.questions.items.length ? <Text style={{ color: WIRE.sub }}>기록을 남기면 질문을 만들어 드려요</Text> : null}
          {h.questions.items.map((q) => (
            <Pressable key={q.id} accessibilityRole="button" onPress={() => h.openQuestion(q.id)}>
              <Box>
                <Text style={{ color: WIRE.ink }}>{q.text}</Text>
                <Text style={{ fontSize: 12, color: WIRE.sub }}>{q.from}</Text>
              </Box>
            </Pressable>
          ))}
          {h.questions.items.length ? <LinkText title="질문 더보기 ›" onPress={() => h.openMoreQuestions(h.questions.items[0].experienceId)} /> : null}
        </View>

        {h.writeMore.length ? (
          <View style={{ gap: 8 }}>
            <SubLabel>더 적어보기</SubLabel>
            {h.writeMore.map((q) => (
              <Pressable key={q.id} accessibilityRole="button" onPress={() => h.openWriteMore(q.id)}>
                <Box soft>
                  <Text style={{ color: WIRE.ink }}>{q.text}</Text>
                  <Text style={{ fontSize: 12, color: WIRE.sub }}>{q.from} · 한 줄 적기 ›</Text>
                </Box>
              </Pressable>
            ))}
          </View>
        ) : null}

        <AnalysisCard />
      </ScrollView>
    </SafeAreaView>
  );
}
