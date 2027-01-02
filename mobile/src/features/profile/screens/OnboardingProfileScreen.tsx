// /onboarding/profile — 프로필 만들기 view (PRF-⑨, P2-T3b). 시안 없음 — 부품·토큰으로 (P3 12/31)
// 저장되면 세션 profile=true → 루트 가드가 (app) 홈으로 보낸다 (여기서 이동하지 않음)
import { useState } from 'react';

import { isAppError } from '@/api/AppError';
import { SessionPanel } from '@/auth/SessionPanel';
import { useSession } from '@/auth/session';
import { ButtonRow, Header, Screen, ScreenScroll, Stack, TextButton, TextField, Txt } from '@/components';
import { ERROR_MESSAGES, VALIDATION_MESSAGES, type ValidationReason } from '@/constants/errors';
import { NICKNAME_MAX, NICKNAME_MIN } from '@/constants/limits';

import { useCreateProfile } from '../hooks';
import { NICKNAME_RULE } from '../nickname';

// 같은 VALIDATION_FAILED 라도 이유(글자 수·연락처 모양)가 있으면 그 문구. 남이 쓰는 닉네임은 NICKNAME_TAKEN 문구
function messageFor(error: unknown): string {
  if (!isAppError(error)) return ERROR_MESSAGES.UNKNOWN;
  const reason = error.details.reason as ValidationReason | undefined;
  return reason && reason in VALIDATION_MESSAGES ? VALIDATION_MESSAGES[reason] : ERROR_MESSAGES[error.code];
}

export function OnboardingProfileScreen() {
  const { session, signOut } = useSession();
  const [nickname, setNickname] = useState('');
  const create = useCreateProfile();
  return (
    <Screen>
      <Header title="프로필 만들기" />
      <ScreenScroll gap={5}>
        {/* TODO(기획): 안내 문구 */}
        <TextField
          label="닉네임"
          required
          value={nickname}
          onChangeText={setNickname}
          placeholder="닉네임"
          help={`${NICKNAME_MIN}~${NICKNAME_MAX}자. ${NICKNAME_RULE}. 학교·전공·학년은 나중에 프로필에서 적을 수 있어요`}
          error={create.error ? messageFor(create.error) : null}
          maxLength={NICKNAME_MAX}
          showCount
          autoCapitalize="none"
          disabled={create.isPending}
        />
        <ButtonRow primary={{ label: create.isPending ? '저장하는 중…' : '저장', disabled: !session || create.isPending, onPress: () => create.mutate(nickname) }} />
        {/* 뒤로가기 없음 — 다른 계정으로 들어가려면 로그아웃 (ROUTING 4.1) */}
        <TextButton label="로그아웃" onPress={() => void signOut()} />
        {__DEV__ ? (
          <Stack gap={1}>
            <Txt variant="detailB" color="secondary">개발용</Txt>
            <SessionPanel />
          </Stack>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
