// /login — 이메일 로그인·가입 view (P2-A). 로직은 useEmailAuth. 시안 없음 — 부품·토큰으로 (P3 12/31)
// 가입 = 같은 화면 안의 분기 (ROUTING 2장). 카카오는 기획 결정 뒤. 개발용 자동 로그인(devLogin)은 개발 패널에 그대로
import { router } from 'expo-router';

import { SessionPanel } from '@/auth/SessionPanel';
import { ButtonRow, Header, Screen, ScreenScroll, Stack, Surface, TextButton, TextField, Txt } from '@/components';
import { PASSWORD_MIN } from '@/constants/limits';

import { useEmailAuth } from '../useEmailAuth';

export function LoginScreen() {
  const a = useEmailAuth();
  const isLogin = a.mode === 'login';
  return (
    <Screen>
      <Header title={isLogin ? '로그인' : '가입하기'} onBack={router.canGoBack() ? () => router.back() : undefined} />
      <ScreenScroll gap={4}>
        {a.checkEmailSentTo ? (
          <Surface tone="blue" gap={3}>
            <Txt variant="heading4B">확인 메일을 보냈어요</Txt>
            <Txt>{a.checkEmailSentTo} 메일함에서 확인 링크를 누른 뒤, 여기로 돌아와 로그인해 주세요.</Txt>
            <Txt variant="detailM" color="secondary">링크를 누르면 빈 페이지가 떠도 확인은 끝난 거예요.</Txt>
            <ButtonRow primary={{ label: '로그인하러 가기', onPress: a.backToLogin }} />
          </Surface>
        ) : (
          <>
            <Txt color="secondary">{isLogin ? '가입한 이메일로 로그인해요' : '이메일과 비밀번호로 가입해요'}</Txt>
            <TextField
              label="이메일"
              value={a.email}
              onChangeText={a.setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              error={a.problems.email}
            />
            <TextField
              label="비밀번호"
              value={a.password}
              onChangeText={a.setPassword}
              help={isLogin ? undefined : `${PASSWORD_MIN}자 이상`}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={isLogin ? 'password' : 'new-password'}
              textContentType={isLogin ? 'password' : 'newPassword'}
              error={a.problems.password}
              onSubmitEditing={() => void a.submit()}
            />
            {a.errorText ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.errorText}</Txt> : null}
            {a.suggestLogin ? <TextButton label="로그인으로 바꾸기" showChevron onPress={a.switchMode} /> : null}
            <ButtonRow primary={{ label: a.submitting ? '보내는 중…' : isLogin ? '로그인' : '가입하기', disabled: a.submitting, onPress: () => void a.submit() }} />
            <TextButton label={isLogin ? '처음이에요 · 가입하기' : '이미 가입했어요 · 로그인'} showChevron onPress={a.switchMode} />
          </>
        )}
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
