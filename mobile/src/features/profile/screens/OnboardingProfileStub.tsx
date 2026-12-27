// 온보딩 프로필 만들기 stub (PRF-⑨, P2-T3b). 디자인 없음 — 닉네임 칸 하나 + 저장, 상태는 글자로
// 저장되면 세션 profile=true → 루트 가드가 (app) 홈으로 보낸다 (여기서 이동하지 않음)
import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';

import { isAppError } from '@/api/AppError';
import { SessionPanel } from '@/auth/SessionPanel';
import { useSession } from '@/auth/session';
import { ERROR_MESSAGES, VALIDATION_MESSAGES, type ValidationReason } from '@/constants/errors';
import { NICKNAME_MAX, NICKNAME_MIN } from '@/constants/limits';
import { ScreenStub } from '@/navigation/ScreenStub';

import { useCreateProfile } from '../hooks';

// 같은 VALIDATION_FAILED 라도 이유(글자 수·연락처 모양)가 있으면 그 문구. 남이 쓰는 닉네임은 NICKNAME_TAKEN 문구
function messageFor(error: unknown): string {
  if (!isAppError(error)) return ERROR_MESSAGES.UNKNOWN;
  const reason = error.details.reason as ValidationReason | undefined;
  return reason && reason in VALIDATION_MESSAGES ? VALIDATION_MESSAGES[reason] : ERROR_MESSAGES[error.code];
}

function NicknameForm() {
  const { mode, session } = useSession();
  const [nickname, setNickname] = useState('');
  const create = useCreateProfile();
  const error = create.error;
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: 'bold' }}>닉네임 ({NICKNAME_MIN}~{NICKNAME_MAX}자, 필수)</Text>
      <TextInput
        value={nickname}
        onChangeText={setNickname}
        placeholder="닉네임"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!create.isPending}
        style={{ borderWidth: 1, padding: 8 }}
      />
      <Button
        title={create.isPending ? '저장 중…' : '저장'}
        disabled={!session || create.isPending}
        onPress={() => create.mutate(nickname)}
      />
      {mode === 'real' ? <Text>저장하면 팀 Supabase profile 에 진짜 행이 생김</Text> : <Text>가짜 세션: 메모리에서만 저장</Text>}
      {error ? (
        isAppError(error) ? (
          <Text>
            에러: {error.code} → 문구 &quot;{messageFor(error)}&quot;
            {Object.keys(error.details).length ? ` · details ${JSON.stringify(error.details)}` : ''}
          </Text>
        ) : (
          <Text>에러 (AppError 아님): {String(error)}</Text>
        )
      ) : null}
    </View>
  );
}

export function OnboardingProfileStub() {
  return (
    <ScreenStub
      id="onboardingProfile"
      extra={
        <View style={{ gap: 16 }}>
          <NicknameForm />
          <SessionPanel />
        </View>
      }
    />
  );
}
