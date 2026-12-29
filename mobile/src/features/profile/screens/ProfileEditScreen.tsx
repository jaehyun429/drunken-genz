// /profile-edit — 프로필 편집 view (N5, PRF-⑩, modal). 로직은 useProfileEdit. 디자인 오면 이 파일만
import { ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NICKNAME_MAX, PROFILE_BIO_MAX, PROFILE_GRADE_MAX, PROFILE_MAJOR_MAX, PROFILE_SCHOOL_MAX } from '@/constants/limits';
import { Field, Hint, ScreenHeader, Section, SubLabel, WIRE, WireButton } from '@/ui/wire';

import { SHOW_LABELS, type ShowKey } from '../profileForm';
import { useProfileEdit } from '../useProfileEdit';

const SHOW_KEYS: ShowKey[] = ['school', 'major', 'grade', 'bio', 'qa'];

export function ProfileEditScreen() {
  const a = useProfileEdit();
  const f = a.form;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="프로필 편집" onBack={a.close} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {a.loading ? <Text>불러오는 중…</Text> : null}
        {a.loadError ? <Hint>{a.loadError}</Hint> : null}
        {f ? (
          <>
            <Section title="닉네임" required>
              <Field value={f.nickname} onChangeText={(v) => a.set('nickname', v)} maxLength={NICKNAME_MAX + 2} invalid={!!a.problems.nickname} />
              {a.problems.nickname ? <Hint>{a.problems.nickname}</Hint> : null}
            </Section>
            {/* TODO(기획): 전공 계열·학년은 고르는 값 목록 (지금 글자 입력) */}
            <Section title="학교">
              <Field value={f.school} onChangeText={(v) => a.set('school', v)} placeholder="남에게는 '서울 소재 대학'처럼 넓혀서 보여요" maxLength={PROFILE_SCHOOL_MAX} />
            </Section>
            <Section title="전공 계열">
              <Field value={f.majorField} onChangeText={(v) => a.set('majorField', v)} placeholder="예: 공학계열" maxLength={PROFILE_MAJOR_MAX} />
            </Section>
            <Section title="학년">
              <Field value={f.grade} onChangeText={(v) => a.set('grade', v)} placeholder="예: 3학년" maxLength={PROFILE_GRADE_MAX} />
            </Section>
            <Section title="한 문장">
              <Field value={f.bio} onChangeText={(v) => a.set('bio', v)} maxLength={PROFILE_BIO_MAX} multiline />
            </Section>
            <SubLabel>남에게 보일 칸 (프로필 공개 때)</SubLabel>
            {!a.verified ? <Hint>학교 인증 뒤에 켤 수 있어요 — 지금은 프로필 공개가 막혀 있어요</Hint> : null}
            {SHOW_KEYS.map((k) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: WIRE.ink }}>{SHOW_LABELS[k]}</Text>
                {/* 인증 전: 켜기만 잠금 (이미 켜진 건 끌 수 있음). 값이 없는 칸은 늘 꺼짐 */}
                <Switch accessibilityLabel={`${SHOW_LABELS[k]} 공개`} value={a.show?.[k] ?? false} onValueChange={() => void a.toggleShow(k)} disabled={!a.verified && !a.show?.[k]} />
              </View>
            ))}
            {a.identifiable ? <Hint>학교·전공·학년을 다 보여주면 누군지 특정될 수 있어요</Hint> : null}
            {a.saveError ? <Hint>{a.saveError}</Hint> : null}
            <WireButton title={a.saving ? '저장하는 중…' : '저장'} onPress={a.save} disabled={!a.canSave} />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
