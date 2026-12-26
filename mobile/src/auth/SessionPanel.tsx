// 세션 상태를 글자로 + 로그아웃·개발 계정 로그인 버튼 (ROADMAP P2-T3). 디자인 없음, stub 의 extra 로만 쓴다
// 이메일·비밀번호는 절대 그리지 않는다 (userId 만)
import { Button, Text, View } from 'react-native';

import { useSession } from './session';

export function SessionPanel() {
  const s = useSession();
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: 'bold' }}>세션 ({s.mode === 'real' ? '진짜 Supabase' : '가짜 — mock'})</Text>
      {s.loading ? <Text>로그인 확인 중…</Text> : null}
      {!s.loading ? (
        <Text>
          로그인 {s.session ? '됨' : '안 됨'} · profile {s.profile ? '있음' : '없음'} · userId {s.userId ?? '-'}
        </Text>
      ) : null}
      {s.error ? <Text>에러: {s.error}</Text> : null}
      {s.session ? (
        <Button title="로그아웃" onPress={() => void s.signOut()} />
      ) : __DEV__ && !s.loading ? (
        <Button title="개발 계정으로 로그인" onPress={() => void s.devSignIn()} />
      ) : null}
    </View>
  );
}
