// 새 비밀번호 정하기 로직 (01/02, ROUTING 4.1 /reset-password). view 는 screens/ResetPasswordScreen
// 메일 링크의 code 로 로그인(화면이 열릴 때 한 번 — code 는 몇 분 안에, 한 번만 쓸 수 있음) → 새 비밀번호 저장 → 홈
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { isAppError } from '@/api';
import { passwordProblem } from '@/auth/emailAuth';
import { useSession } from '@/auth/session';
import { ERROR_MESSAGES, type ErrorCode } from '@/constants/errors';

// 비밀번호를 바꾸고 끝낸 링크의 code. 안드로이드는 링크로 켠 앱이 꺼졌다 다시 켜지면 같은 링크를 또 준다 —
// 그때 '만료된 링크' 대신 그냥 홈으로 (01/02 배포 빌드에서 확인). 이미 쓴 code 라 남아 있어도 쓸 수 없다
const DONE_KEY = 'auth.resetLinkDone';

const codeOf = (e: unknown): ErrorCode => (isAppError(e) ? e.code : 'UNKNOWN');

export function useResetPassword() {
  const session = useSession();
  const params = useLocalSearchParams<{ code?: string; error_code?: string }>();
  // 링크에 code 가 없으면(만료면 Supabase 가 error_code 를 붙여 보냄) 처음부터 막힌 상태
  const [link, setLink] = useState<'opening' | 'ready' | ErrorCode>(params.code ? 'opening' : 'AUTH_RESET_LINK_INVALID');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null);
  const opened = useRef<string | null>(null);

  const open = (code: string) => {
    setLink('opening');
    session.openPasswordResetLink(code).then(
      () => setLink('ready'),
      (e: unknown) => setLink(codeOf(e)),
    );
  };

  useEffect(() => {
    const code = params.code;
    if (!code || opened.current === code) return; // 같은 code 를 두 번 보내면 두 번째가 실패한다
    opened.current = code;
    AsyncStorage.getItem(DONE_KEY)
      .catch(() => null)
      .then((done) => (done === code ? router.replace('/') : open(code)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 링크가 바뀔 때만
  }, [params.code]);

  const problems = { password: passwordProblem(password), again: again === password ? null : '두 비밀번호가 달라요' };

  const submit = async () => {
    setTouched(true);
    if (saving || problems.password || problems.again) return;
    setSaving(true);
    setErrorCode(null);
    try {
      await session.changePassword(password);
      if (params.code) await AsyncStorage.setItem(DONE_KEY, params.code).catch(() => {});
      router.replace('/');
    } catch (e) {
      const code = codeOf(e);
      if (code === 'AUTH_RESET_LINK_INVALID') setLink(code);
      else setErrorCode(code);
    } finally {
      setSaving(false);
    }
  };

  const linkError = link !== 'opening' && link !== 'ready' ? link : null;
  return {
    opening: link === 'opening',
    linkErrorText: linkError ? ERROR_MESSAGES[linkError] : null,
    // 인터넷이 끊긴 것뿐이면 같은 링크로 다시, 아니면 메일을 다시 받아야 함
    linkAction:
      linkError === 'NETWORK' && params.code
        ? { label: '다시 시도', onPress: () => open(params.code!) }
        : session.session
          ? { label: '홈으로', onPress: () => router.replace('/') }
          : { label: '메일 다시 받기', onPress: () => router.replace('/login?mode=reset') },
    password,
    setPassword,
    again,
    setAgain,
    problems: touched ? problems : { password: null, again: null },
    saving,
    submit,
    errorText: errorCode ? ERROR_MESSAGES[errorCode] : null,
  };
}
