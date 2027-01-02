// /reset-password — 메일 링크로 들어와 새 비밀번호를 정하는 view (01/02). 로직은 useResetPassword. TODO(디자인): 시안 없음, TODO(기획): 문구 임시
import { ButtonRow, Header, Result, Screen, ScreenScroll, TextField, Txt } from '@/components';
import { PASSWORD_MIN } from '@/constants/limits';

import { useResetPassword } from '../useResetPassword';

export function ResetPasswordScreen() {
  const r = useResetPassword();
  return (
    <Screen>
      <Header title="새 비밀번호" />
      <ScreenScroll gap={4}>
        {r.opening ? (
          <Txt color="secondary">링크를 확인하는 중…</Txt>
        ) : r.linkErrorText ? (
          <Result type="error" title="비밀번호를 바꿀 수 없어요" description={r.linkErrorText} action={r.linkAction} />
        ) : (
          <>
            <Txt color="secondary">앞으로 쓸 비밀번호를 정해 주세요</Txt>
            <TextField
              label="새 비밀번호"
              value={r.password}
              onChangeText={r.setPassword}
              help={`${PASSWORD_MIN}자 이상`}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              error={r.problems.password}
            />
            <TextField
              label="한 번 더"
              value={r.again}
              onChangeText={r.setAgain}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              error={r.problems.again}
              onSubmitEditing={() => void r.submit()}
            />
            {r.errorText ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{r.errorText}</Txt> : null}
            <ButtonRow primary={{ label: r.saving ? '바꾸는 중…' : '비밀번호 바꾸기', disabled: r.saving, onPress: () => void r.submit() }} />
          </>
        )}
      </ScreenScroll>
    </Screen>
  );
}
