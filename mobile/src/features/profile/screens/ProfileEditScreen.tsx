// /profile-edit — 프로필 편집 view (N5, PRF-⑩, modal). 로직은 useProfileEdit. 시안은 나중에 — 부품·토큰으로 (P3 12/31)
import { ButtonRow, Header, InlineNotice, Radio, Screen, ScreenScroll, Section, TextButton, TextField, ToggleRow, Txt } from '@/components';
import { NICKNAME_MAX, PROFILE_GRADE_MAX, PROFILE_MAJOR_MAX, PROFILE_SCHOOL_MAX } from '@/constants/limits';

import { NICKNAME_RULE } from '../nickname';
import { SHOW_LABELS, type ShowKey } from '../profileForm';
import { useProfileEdit } from '../useProfileEdit';

const SHOW_KEYS: ShowKey[] = ['school', 'major', 'grade', 'bio', 'qa'];

export function ProfileEditScreen() {
  const a = useProfileEdit();
  const f = a.form;
  return (
    <Screen>
      <Header title="프로필 편집" onBack={a.close} backIcon="close" backLabel="닫기" />
      <ScreenScroll gap={5}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.loadError}</Txt> : null}
        {f ? (
          <>
            <TextField label="닉네임" required value={f.nickname} onChangeText={(v) => a.set('nickname', v)} maxLength={NICKNAME_MAX} showCount help={NICKNAME_RULE} error={a.problems.nickname} />
            {/* TODO(기획): 전공 계열·학년은 고르는 값 목록 (지금 글자 입력) */}
            <TextField label="학교" value={f.school} onChangeText={(v) => a.set('school', v)} help="남에게는 '서울 소재 대학'처럼 넓혀서 보여요" maxLength={PROFILE_SCHOOL_MAX} />
            <TextField label="전공 계열" value={f.majorField} onChangeText={(v) => a.set('majorField', v)} placeholder="예: 공학계열" maxLength={PROFILE_MAJOR_MAX} />
            <TextField label="학년" value={f.grade} onChangeText={(v) => a.set('grade', v)} placeholder="예: 3학년" maxLength={PROFILE_GRADE_MAX} />
            {/* 직접 쓰는 칸 없음 — 분석에서 확인한 공개용 문장만 (확정표 26.1) */}
            <Section title="한 문장" help="분석에서 확인한 공개용 문장 중에서 골라요">
              {a.bio.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
              {a.bio.error ? <TextButton label="문장을 못 불러왔어요 · 다시 시도" onPress={a.bio.retry} /> : null}
              {a.bio.options.map((o) => (
                <Radio key={o.value} label={o.label} sub={o.sub} selected={f.bio.trim() === o.value} onPress={() => a.set('bio', o.value)} />
              ))}
              {/* TODO(기획): 문구 */}
              {!a.bio.loading && !a.bio.error && !a.bio.hasConfirmed ? <InlineNotice icon="lock" text="분석에서 문장을 확인하면 고를 수 있어요" /> : null}
            </Section>
            <Section title="남에게 보일 칸" help="프로필 공개 때 보여요">
              {!a.verified ? <InlineNotice icon="lock" text="학교 인증 뒤에 켤 수 있어요 — 지금은 프로필 공개가 막혀 있어요" /> : null}
              {SHOW_KEYS.map((k) => (
                // 인증 전: 켜기만 잠금 (이미 켜진 건 끌 수 있음). 값이 없는 칸은 늘 꺼짐
                <ToggleRow key={k} label={SHOW_LABELS[k]} value={a.show?.[k] ?? false} onChange={() => void a.toggleShow(k)} disabled={!a.verified && !a.show?.[k]} />
              ))}
              {a.identifiable ? <InlineNotice text="학교·전공·학년을 다 보여주면 누군지 특정될 수 있어요" /> : null}
            </Section>
            {a.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.saveError}</Txt> : null}
            <ButtonRow primary={{ label: a.saving ? '저장하는 중…' : '저장', disabled: !a.canSave, onPress: a.save }} />
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
