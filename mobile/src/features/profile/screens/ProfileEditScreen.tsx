// /profile-edit — 프로필 편집 view (PRF-02, modal). 로직은 useProfileEdit. 순서·글자는 피그마 1:458
import { Header, InlineNotice, Radio, Screen, ScreenScroll, Section, Stack, TextButton, TextField, ToggleRow, Txt } from '@/components';
import { NICKNAME_MAX, PROFILE_GRADE_MAX, PROFILE_MAJOR_MAX, PROFILE_SCHOOL_MAX } from '@/constants/limits';

import { NICKNAME_RULE } from '../nickname';
import { IDENTIFIABLE_NOTICE, SHOW_LABELS, canToggleShow, type ShowKey } from '../profileForm';
import { useProfileEdit } from '../useProfileEdit';

export function ProfileEditScreen() {
  const a = useProfileEdit();
  const f = a.form;
  // 값이 없는 칸은 늘 꺼짐
  const show = (key: ShowKey, sub?: string) => {
    const on = a.show?.[key] ?? false;
    return <ToggleRow label={`${SHOW_LABELS[key]} 공개`} sub={sub} value={on} onChange={() => void a.toggleShow(key)} disabled={!canToggleShow(a.verified, on)} />;
  };
  return (
    <Screen>
      <Header title="프로필 편집" onBack={a.close} right={<TextButton label={a.saving ? '저장 중…' : '저장'} disabled={!a.canSave} onPress={a.save} />} />
      <ScreenScroll gap={5}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.loadError}</Txt> : null}
        {a.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.saveError}</Txt> : null}
        {f ? (
          <>
            <TextField label="닉네임" required value={f.nickname} onChangeText={(v) => a.set('nickname', v)} maxLength={NICKNAME_MAX} showCount help={NICKNAME_RULE} error={a.problems.nickname} />
            <Section title="무엇을 보여줄까요?" gap={5}>
              {!a.verified ? <InlineNotice icon="lock" text="학교 인증 뒤에 켤 수 있어요 — 지금은 프로필 공개가 막혀 있어요" /> : null}
              {/* TODO(기획): 학교를 '서울 소재 대학'처럼 넓게 보일지·고르는 값으로 할지, 전공 계열·학년 목록 (팀_질문 J-08·J-23). 지금은 글자 입력 */}
              <Stack gap={1}>
                <TextField label={SHOW_LABELS.school} value={f.school} onChangeText={(v) => a.set('school', v)} maxLength={PROFILE_SCHOOL_MAX} error={a.problems.school} />
                {show('school')}
              </Stack>
              <Stack gap={1}>
                <TextField label={SHOW_LABELS.major} value={f.majorField} onChangeText={(v) => a.set('majorField', v)} placeholder="예: 공학계열" maxLength={PROFILE_MAJOR_MAX} error={a.problems.majorField} />
                {show('major')}
              </Stack>
              <Stack gap={1}>
                <TextField label={SHOW_LABELS.grade} value={f.grade} onChangeText={(v) => a.set('grade', v)} placeholder="예: 3학년" maxLength={PROFILE_GRADE_MAX} error={a.problems.grade} />
                {show('grade')}
              </Stack>
              {/* 직접 쓰는 칸 없음 — 분석에서 확인한 공개용 문장만 (확정표 26.1) */}
              <Stack gap={2}>
                <Txt variant="bodyB">{SHOW_LABELS.bio}</Txt>
                {a.bio.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
                {a.bio.error ? <TextButton label="문장을 못 불러왔어요 · 다시 시도" onPress={a.bio.retry} /> : null}
                {a.bio.options.map((o) => (
                  <Radio key={o.value} label={o.label} sub={o.sub} selected={f.bio.trim() === o.value} onPress={() => a.set('bio', o.value)} />
                ))}
                {/* TODO(기획): 문구 */}
                {!a.bio.loading && !a.bio.error && !a.bio.hasConfirmed ? <InlineNotice icon="lock" text="분석에서 문장을 확인하면 고를 수 있어요" /> : null}
                {show('bio')}
              </Stack>
              {show('qa', '받은 질문과 답변')}
              {a.identifiable ? <InlineNotice tone="warning" text={IDENTIFIABLE_NOTICE} /> : null}
            </Section>
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
