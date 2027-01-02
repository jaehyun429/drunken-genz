// 세션 상태를 글자로 + 로그아웃·개발 계정 로그인 버튼 (ROADMAP P2-T3). 디자인 없음, stub 의 extra 로만 쓴다
// 이메일·비밀번호는 절대 그리지 않는다 (userId 만)
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { resetCostCounts, useCostCounts } from '@/api/costMeter';
import { checkServer, type ServerCheckLine } from '@/api/serverCheck';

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
      {s.session && s.hasSecondDevAccount ? (
        // 개발용: Q&A 처럼 두 사람이 필요한 확인 (마지막_확인.md). .env.local _2 가 없으면 안 보임
        <Button title={`계정 1 ↔ 계정 2 (지금: ${s.devAccount ? `계정 ${s.devAccount}` : '다른 계정'})`} onPress={() => void s.devSwitchAccount()} />
      ) : null}
      {s.session ? (
        <Button title="로그아웃" onPress={() => void s.signOut()} />
      ) : __DEV__ && !s.loading ? (
        <Button title="개발 계정으로 로그인" onPress={() => void s.devSignIn()} />
      ) : null}
      {__DEV__ ? <ServerCheck /> : null}
      {__DEV__ ? <CostCounter /> : null}
    </View>
  );
}

// 개발용: 서버 주소(EXPO_PUBLIC_API_URL)가 닿는지 — Claude 안 부르는 GET 만 (src/api/serverCheck.ts)
function ServerCheck() {
  const [lines, setLines] = useState<ServerCheckLine[] | 'running' | null>(null);
  return (
    <View style={{ gap: 2 }}>
      <Button
        title="서버 확인 (GET 만)"
        disabled={lines === 'running'}
        onPress={() => {
          setLines('running');
          void checkServer().then(setLines);
        }}
      />
      {lines === 'running' ? <Text>서버 확인 중…</Text> : null}
      {Array.isArray(lines)
        ? lines.map((l) => (
            <Text key={l.name}>
              {l.ok ? '✅' : '❌'} {l.name}: {l.detail}
            </Text>
          ))
        : null}
    </View>
  );
}

// 개발용: 이번 세션 💰 (Claude 를 부를 수 있는) 호출 수 — src/api/costMeter.ts
function CostCounter() {
  const counts = useCostCounts();
  const entries = Object.entries(counts);
  const total = entries.reduce((n, [, c]) => n + c, 0);
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ fontWeight: 'bold' }}>이번 세션 💰 호출 {total}번</Text>
      {entries.map(([label, c]) => (
        <Text key={label}>
          · {label}: {c}번
        </Text>
      ))}
      {total ? <Button title="💰 카운터 0으로" onPress={resetCostCounts} /> : null}
    </View>
  );
}
