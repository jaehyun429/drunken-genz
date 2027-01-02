// /record/saved — 저장 완료 view. 로직은 useRecordSaved — 디자인(P3, 프로토타입 REC-07a)이 오면 이 파일만 갈아엎는다

import { ButtonRow, Checkbox, LabeledText, Radio, Screen, ScreenScroll, Section, Stack, Surface, TagRow, TextButton, Txt } from '@/components';
import { conditionChips } from '@/features/cards/format';
import { periodOf } from '@/features/explore/parts';
import { ReminderPrompt } from '@/features/notifications/screens/ReminderPrompt';

import { useRecordSaved } from '../useRecordSaved';

export function RecordSavedScreen() {
  const s = useRecordSaved();
  const e = s.experience.data;
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenScroll gap={4}>
        <Txt variant="heading3B" accessibilityRole="header">
          저장했어요
        </Txt>
        <Txt color="secondary">이 기록으로 질문을 만들고 있어요 — 조금 뒤 탐색에서 볼 수 있어요.</Txt>
        {s.experience.isPending ? <Txt>불러오는 중…</Txt> : null}
        {s.experience.isError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">저장은 됐지만 요약을 못 불러왔어요</Txt> : null}
        {e ? (
          <Surface gap={3}>
            <Txt variant="heading4B">{e.activityName}</Txt>
            <TagRow tags={[e.status === 'in_progress' ? '진행 중' : '끝', e.genre, e.type ?? '', e.role, periodOf(e)]} />
            <LabeledText label="주로 한 일" values={[...e.didChips, ...e.customChips]} />
            <LabeledText label="조건" values={conditionChips(e.conditions)} />
            <LabeledText label="상황" values={e.situationChips} />
            <LabeledText label="느낀 점" values={e.emotionChips} />
            <LabeledText label="한 줄" values={[e.oneLiner]} />
          </Surface>
        ) : null}
        {e && !s.alreadyPublic ? (
          // REC-07a-② 공개 범위 (01/02 결정 8-2)
          <Section title="누가 볼 수 있게 할까요?" help="지금은 나만 볼 수 있어요. 나중에 공개 설정에서 바꿀 수 있어요" gap={1}>
            <Radio label="나만 보기" selected={s.choice.visibility === 'private'} onPress={() => s.pickVisibility('private')} />
            <Radio label="익명으로 공개" sub="이름은 안 보이고, 학교·기간은 넓게 보여요. 미리보기에서 확인한 뒤 공개돼요" selected={s.choice.visibility === 'anonymous'} onPress={() => s.pickVisibility('anonymous')} />
            <Radio label="프로필로 공개" sub="학교 인증 후에 쓸 수 있어요" disabled onPress={() => {}} />
            <Checkbox label="앞으로 쓰는 모든 글에 같은 공개 범위" selected={s.choice.sameForAll} onPress={s.toggleSameForAll} />
            {s.defaultError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">공개 범위를 기억하지 못했어요. 다시 눌러 주세요</Txt> : null}
          </Section>
        ) : null}
        {/* REC-07a-④ 진행 중일 때만 (상자 안에서 판단) */}
        {s.id ? <ReminderPrompt experienceId={s.id} onEdit={s.goReminder} /> : null}
        <Stack gap={3}>
          <ButtonRow secondary={{ label: '더 수정하기', disabled: !s.id, onPress: s.goEdit }} primary={s.choice.visibility === 'anonymous' && e && !s.alreadyPublic ? { label: '공개 미리보기', onPress: s.goPreview } : { label: '홈으로', onPress: s.goHome }} />
          {s.choice.visibility === 'anonymous' && e && !s.alreadyPublic ? <TextButton label="나중에 공개하고 홈으로" showChevron onPress={s.goHome} /> : null}
          {s.alreadyPublic ? <TextButton label="공개 중이에요 · 공개 설정" showChevron onPress={s.goPublish} /> : null}
          <TextButton label="경험 보기" showChevron onPress={s.goExperience} disabled={!s.id} />
          {s.canSummarize ? <TextButton label="정리 확인" showChevron onPress={s.goSummarize} disabled={!s.id} /> : null}
        </Stack>
      </ScreenScroll>
    </Screen>
  );
}
