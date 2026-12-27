// /experience/[id]/publish — 공개 설정 view (PUB-01). 로직은 usePublishFlow — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isAppError } from '@/api';
import { ERROR_MESSAGES } from '@/constants/errors';
import { cardMetaLine } from '@/features/cards/format';
import { confirm as ask } from '@/navigation/confirm';
import { Box, Chip, ChipWrap, Hint, RadioRow, ScreenHeader, WIRE, WireButton } from '@/ui/wire';

import { usePublishFlow } from '../usePublishFlow';

// TODO(기획): 문구 임시
const FIELD_LABEL: Record<string, string> = { role: '역할', official_period: '기수', place: '장소', activity_name: '활동명', org: '학교·기관' };

const errText = (e: unknown) => (isAppError(e) ? `${ERROR_MESSAGES[e.code]} (${e.code})` : String(e));

export function PublishScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const flow = usePublishFlow(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/experience/[id]', params: { id } } as unknown as Href));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="공개 설정" onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {flow.status.isPending ? <Text>불러오는 중…</Text> : null}
        {flow.status.isError ? (
          // 서버(재현 맥 + ngrok)가 잠깐 안 닿을 때가 있음 → 다시 불러오기. 코드가 화면에 보이게 (12/27 하영 제보 — 재현 안 됨)
          <View style={{ gap: 8 }}>
            <Hint>공개 상태를 못 불러왔어요 — {errText(flow.status.error)}</Hint>
            <View style={{ flexDirection: 'row' }}>
              <WireButton title={flow.status.isFetching ? '불러오는 중…' : '다시 불러오기'} kind="secondary" disabled={flow.status.isFetching} onPress={() => void flow.status.refetch()} />
            </View>
          </View>
        ) : null}
        {flow.step === 'status' && flow.status.data ? <StatusPart flow={flow} /> : null}
        {flow.step === 'preview' ? <PreviewPart flow={flow} /> : null}
        {flow.step === 'done' ? (
          <Box soft>
            <Text style={{ fontSize: 17, fontWeight: '700', color: WIRE.ink }}>공개했어요</Text>
            <Text style={{ color: WIRE.sub }}>다른 사람의 질문에 관련 경험으로 보일 수 있어요. 언제든 내릴 수 있어요.</Text>
            <View style={{ flexDirection: 'row' }}>
              <WireButton title="확인" onPress={back} />
            </View>
          </Box>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

type Flow = ReturnType<typeof usePublishFlow>;

function StatusPart({ flow }: { flow: Flow }) {
  const s = flow.status.data!;
  if (!flow.published) {
    return (
      <View style={{ gap: 12 }}>
        <Text style={{ color: WIRE.ink }}>지금은 나만 보기예요.</Text>
        <RadioRow title="익명으로 공개" sub="이름은 안 보이고, 학교·기간은 넓게 보여요" selected onPress={() => {}} />
        {/* 프로필 공개는 학교 인증 뒤 (CLAUDE.md 4장) — 베타에선 서버가 403 */}
        <RadioRow title="프로필로 공개 (학교 인증 후)" sub="베타에서는 쓸 수 없어요" selected={false} onPress={() => {}} />
        <View style={{ flexDirection: 'row' }}>
          <WireButton title="미리보기" onPress={flow.startPreview} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <Box soft>
        <Text style={{ fontWeight: '600', color: WIRE.ink }}>익명으로 공개 중</Text>
        {s.publishedAt ? <Text style={{ color: WIRE.sub }}>공개한 날 {s.publishedAt.slice(0, 10)}</Text> : null}
        {s.changedSincePublish ? <Hint>공개한 뒤 기록을 고쳤어요. 다시 공개할까요?</Hint> : null}
      </Box>
      <ChipWrap>
        <Chip
          label={s.acceptQuestions ? '질문 받기 켜짐' : '질문 받기 꺼짐'}
          selected={s.acceptQuestions}
          disabled={flow.settings.isPending}
          onPress={() => flow.settings.mutate(!s.acceptQuestions)}
        />
      </ChipWrap>
      {flow.settings.isError ? <Hint>{errText(flow.settings.error)}</Hint> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <WireButton
          title={flow.unpublish.isPending ? '내리는 중…' : '공개 내리기'}
          kind="secondary"
          disabled={flow.unpublish.isPending}
          onPress={() =>
            void ask({ title: '공개를 내릴까요?', message: '카드와 Q&A 가 바로 안 보이게 돼요', ok: '내리기', cancel: '취소' }).then(
              (ok) => ok && flow.unpublish.mutate(s.experienceId),
            )
          }
        />
        <WireButton title={s.changedSincePublish ? '다시 공개' : '미리보기 다시'} onPress={flow.startPreview} />
      </View>
      {flow.unpublish.isError ? <Hint>{errText(flow.unpublish.error)}</Hint> : null}
    </View>
  );
}

function PreviewPart({ flow }: { flow: Flow }) {
  const p = flow.preview;
  if (flow.previewQuery.isFetching && !p) return <Text>미리보기 만드는 중…</Text>;
  if (flow.previewQuery.isError && !p) return <Hint>미리보기를 못 만들었어요 — {errText(flow.previewQuery.error)}</Hint>;
  if (!p) return null;
  return (
    <View style={{ gap: 14 }}>
      {flow.staleNotice ? <Hint>미리보기 뒤에 기록이 바뀌었어요. 바뀐 모습을 다시 확인해 주세요.</Hint> : null}
      <Text style={{ fontWeight: '600', color: WIRE.ink }}>다른 사람에게 이렇게 보여요</Text>
      <View style={{ borderWidth: 1, borderColor: WIRE.ink, padding: 12, gap: 6 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: WIRE.ink }}>{p.card.activityName ?? '(이름 가림)'}</Text>
        <Text style={{ fontSize: 13, color: WIRE.sub }}>{cardMetaLine(p.card)}</Text>
        {p.card.oneLiner ? <Text style={{ color: WIRE.ink }}>{p.card.oneLiner}</Text> : null}
        {p.card.blurred ? <Text style={{ fontSize: 13, color: WIRE.sub }}>ⓘ 익명 보호를 위해 일부 정보는 넓게 표시돼요</Text> : null}
      </View>
      {p.maskSuggestions.length ? (
        <View style={{ gap: 8 }}>
          <Text style={{ fontWeight: '600', color: WIRE.ink }}>가리면 좋은 곳</Text>
          {p.maskSuggestions.map((m) => (
            <Box key={m.field} soft>
              <Text style={{ color: WIRE.ink }}>
                {FIELD_LABEL[m.field] ?? m.field}: {m.original} → {m.suggested ?? '숨김'}
              </Text>
              <Text style={{ fontSize: 13, color: WIRE.sub }}>{m.reason}</Text>
              <ChipWrap>
                <Chip label="가리기" selected={flow.decisionOf(m.field) === 'accept'} onPress={() => flow.decide(m.field, 'accept')} />
                <Chip label="그대로" selected={flow.decisionOf(m.field) === 'keep'} onPress={() => flow.decide(m.field, 'keep')} />
              </ChipWrap>
            </Box>
          ))}
        </View>
      ) : null}
      {p.piiWarnings.length ? (
        <Box soft>
          <Text style={{ color: WIRE.ink }}>연락처가 들어 있어요</Text>
          <Text style={{ fontSize: 13, color: WIRE.sub }}>
            {p.piiWarnings.map((w) => `${FIELD_LABEL[w.field] ?? w.field}${w.chip ? `(${w.chip})` : ''}`).join(', ')} — 기록을 고친 뒤 공개해 주세요
          </Text>
        </Box>
      ) : null}
      <ChipWrap>
        <Chip label={flow.acceptQuestions ? '질문 받기 켜짐' : '질문 받기 꺼짐'} selected={flow.acceptQuestions} onPress={() => flow.setAcceptQuestions(!flow.acceptQuestions)} />
      </ChipWrap>
      {flow.confirm.isError ? <Hint>공개하지 못했어요 — {errText(flow.confirm.error)}</Hint> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <WireButton title="취소" kind="secondary" onPress={() => flow.setStep('status')} />
        <WireButton title={flow.confirm.isPending ? '공개하는 중…' : '익명으로 공개'} disabled={flow.confirm.isPending} onPress={flow.submit} />
      </View>
    </View>
  );
}
