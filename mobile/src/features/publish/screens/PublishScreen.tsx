// /experience/[id]/publish — 공개 설정 view (PUB-01). 로직은 usePublishFlow — 디자인(P3)이 오면 이 파일만 갈아엎는다
import { router, useLocalSearchParams, type Href } from 'expo-router';

import { ButtonRow, Chip, ChipGroup, Header, Radio, Screen, ScreenScroll, Stack, Surface, Txt } from '@/components';
import { isAppError } from '@/api';
import { ERROR_MESSAGES } from '@/constants/errors';
import { cardMetaLine } from '@/features/cards/format';
import { confirm as ask } from '@/navigation/confirm';

import { FIELD_LABEL } from '../piiPlaces';
import { usePublishFlow } from '../usePublishFlow';

const errText = (e: unknown) => (isAppError(e) ? `${ERROR_MESSAGES[e.code]} (${e.code})` : String(e));

export function PublishScreen() {
  const { id, start } = useLocalSearchParams<{ id: string; start?: string }>();
  const fromRecord = start === 'preview';
  const flow = usePublishFlow(id, fromRecord);
  // 저장 직후에 왔으면 돌아갈 화면이 경험 상세가 아니라서 그리로 보냄 (ROUTING F4)
  const back = () => (router.canGoBack() && !fromRecord ? router.back() : router.replace({ pathname: '/experience/[id]', params: { id } } as unknown as Href));
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="공개 설정" onBack={back} />
      <ScreenScroll gap={4}>
        {flow.status.isPending ? <Txt>불러오는 중…</Txt> : null}
        {flow.status.isError ? (
          // 서버(재현 맥 + ngrok)가 잠깐 안 닿을 때가 있음 → 다시 불러오기. 코드가 화면에 보이게 (12/27 하영 제보 — 재현 안 됨)
          <Stack gap={2}>
            <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">공개 상태를 못 불러왔어요 — {errText(flow.status.error)}</Txt>
            <ButtonRow secondary={{ label: flow.status.isFetching ? '불러오는 중…' : '다시 불러오기', disabled: flow.status.isFetching, onPress: () => void flow.status.refetch() }} />
          </Stack>
        ) : null}
        {flow.step === 'status' && flow.status.data ? <StatusPart flow={flow} /> : null}
        {flow.step === 'preview' ? <PreviewPart flow={flow} /> : null}
        {flow.step === 'done' ? (
          <Surface tone="blue">
            <Txt variant="heading4B">공개했어요</Txt>
            <Txt color="secondary">다른 사람의 질문에 관련 경험으로 보일 수 있어요. 언제든 내릴 수 있어요.</Txt>
            <ButtonRow primary={{ label: '확인', onPress: back }} />
          </Surface>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}

type Flow = ReturnType<typeof usePublishFlow>;

function StatusPart({ flow }: { flow: Flow }) {
  const s = flow.status.data!;
  if (!flow.published) {
    return (
      <Stack gap={3}>
        <Txt>지금은 나만 보기예요.</Txt>
        <Radio label="익명으로 공개" sub="이름은 안 보이고, 학교·기간은 넓게 보여요" selected onPress={() => {}} />
        {/* 프로필 공개는 학교 인증 뒤 (CLAUDE.md 4장) — 베타에선 서버가 403 */}
        <Radio label="프로필로 공개 (학교 인증 후)" sub="베타에서는 쓸 수 없어요" disabled onPress={() => {}} />
        <ButtonRow primary={{ label: '미리보기', onPress: flow.startPreview }} />
      </Stack>
    );
  }
  return (
    <Stack gap={3}>
      <Surface tone="blue">
        <Txt variant="bodyB">익명으로 공개 중</Txt>
        {s.publishedAt ? <Txt color="secondary">공개한 날 {s.publishedAt.slice(0, 10)}</Txt> : null}
        {s.changedSincePublish ? <Txt variant="detailM" color="secondary">공개한 뒤 기록을 고쳤어요. 다시 공개할까요?</Txt> : null}
      </Surface>
      <ChipGroup>
        <Chip
          label={s.acceptQuestions ? '질문 받기 켜짐' : '질문 받기 꺼짐'}
          selected={s.acceptQuestions}
          disabled={flow.settings.isPending}
          onPress={() => flow.settings.mutate(!s.acceptQuestions)}
        />
      </ChipGroup>
      {flow.settings.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{errText(flow.settings.error)}</Txt> : null}
      <ButtonRow secondary={{ label: flow.unpublish.isPending ? '내리는 중…' : '공개 내리기', disabled: flow.unpublish.isPending, onPress: () =>
            void ask({ title: '공개를 내릴까요?', message: '카드와 Q&A 가 바로 안 보이게 돼요', ok: '내리기', cancel: '취소' }).then(
              (ok) => ok && flow.unpublish.mutate(s.experienceId),
            ) }} primary={{ label: s.changedSincePublish ? '다시 공개' : '미리보기 다시', onPress: flow.startPreview }} />
      {flow.unpublish.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{errText(flow.unpublish.error)}</Txt> : null}
    </Stack>
  );
}

function PreviewPart({ flow }: { flow: Flow }) {
  const p = flow.preview;
  if (flow.previewQuery.isFetching && !p) return <Txt>미리보기 만드는 중…</Txt>;
  if (flow.previewQuery.isError && !p) return <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">미리보기를 못 만들었어요 — {errText(flow.previewQuery.error)}</Txt>;
  if (!p) return null;
  return (
    <Stack gap={4}>
      {flow.staleNotice ? <Txt variant="detailM" color="secondary">미리보기 뒤에 기록이 바뀌었어요. 바뀐 모습을 다시 확인해 주세요.</Txt> : null}
      <Txt variant="bodyB">다른 사람에게 이렇게 보여요</Txt>
      <Surface>
        <Txt variant="heading4B">{p.card.activityName ?? '(이름 가림)'}</Txt>
        <Txt variant="detailM" color="secondary">{cardMetaLine(p.card)}</Txt>
        {p.card.oneLiner ? <Txt>{p.card.oneLiner}</Txt> : null}
        {p.card.blurred ? <Txt variant="detailM" color="secondary">익명 보호를 위해 일부 정보는 넓게 표시돼요</Txt> : null}
      </Surface>
      {p.maskSuggestions.length ? (
        <Stack gap={2}>
          <Txt variant="bodyB">가리면 좋은 곳</Txt>
          {p.maskSuggestions.map((m) => (
            <Surface tone="blue" key={m.field}>
              <Txt>
                {FIELD_LABEL[m.field] ?? m.field}: {m.original} → {m.suggested ?? '숨김'}
              </Txt>
              <Txt variant="detailM" color="secondary">{m.reason}</Txt>
              <ChipGroup>
                <Chip label="가리기" selected={flow.decisionOf(m.field) === 'accept'} onPress={() => flow.decide(m.field, 'accept')} />
                <Chip label="그대로" selected={flow.decisionOf(m.field) === 'keep'} onPress={() => flow.decide(m.field, 'keep')} />
              </ChipGroup>
            </Surface>
          ))}
        </Stack>
      ) : null}
      <ChipGroup>
        <Chip label={flow.acceptQuestions ? '질문 받기 켜짐' : '질문 받기 꺼짐'} selected={flow.acceptQuestions} onPress={() => flow.setAcceptQuestions(!flow.acceptQuestions)} />
      </ChipGroup>
      {/* 연락처 경고 (결정표 6): 막지 않음. 버튼 바로 위에 두어 누르기 전에 보이게. "검토 필요" 표시는 서버 일 (명세_차이 B-22) */}
      {flow.piiPlaces.length ? (
        <Surface gap={3}>
          <Stack gap={1}>
            <Txt variant="bodyB" color="error">연락처로 보이는 글이 있어요</Txt>
            <Txt variant="detailM" color="secondary">공개하면 다른 사람이 볼 수 있어요. 빼려면 취소하고 기록을 고쳐 주세요.</Txt>
          </Stack>
          {flow.piiPlaces.map((w) => (
            <Stack gap={1} key={w.key}>
              <Txt variant="detailB" color="secondary">{w.place} · {w.kinds.join(', ')}</Txt>
              {w.text ? <Txt>{w.text}</Txt> : null}
            </Stack>
          ))}
        </Surface>
      ) : null}
      {flow.confirm.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">공개하지 못했어요 — {errText(flow.confirm.error)}</Txt> : null}
      <ButtonRow secondary={{ label: '취소', onPress: () => flow.setStep('status') }} primary={{ label: flow.confirm.isPending ? '공개하는 중…' : flow.piiPlaces.length ? '그대로 공개' : '익명으로 공개', disabled: flow.confirm.isPending, onPress: flow.submit }} />
    </Stack>
  );
}
