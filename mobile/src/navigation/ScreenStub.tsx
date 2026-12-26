// 뼈대 단계의 간판 화면 (ROUTING 0.5, ROADMAP P1-T4). 디자인 없음 — 글자와 기본 버튼만.
// 화면 정보는 screens.ts 표에서 읽는다. 디자인이 오면 라우트 파일이 이 컴포넌트 대신 진짜 화면을 import 한다
import { router, useLocalSearchParams, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Button, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SCREENS, type Exit, type ScreenKey } from './screens';

const VIA_LABEL = { DB: 'DB', API: 'API', local: '로컬', auth: 'Auth' } as const;

// '$이름' 값은 지금 화면이 받은 같은 이름의 param 으로 바꾼다
function resolveParams(params: Record<string, string> | undefined, current: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(params ?? {})) {
    const resolved = value.startsWith('$') ? current[value.slice(1)] : value;
    // 넘길 값이 없으면 빼서 주소에 ?editId= 같은 빈 칸이 안 붙게
    if (resolved) out[key] = resolved;
  }
  return out;
}

// onExit: 화면이 이동을 가로챌 때 (예: 기록 저장 완료 → 모달 전체 닫기). true 를 돌려주면 여기서는 이동하지 않는다
type OnExit = (exit: Exit, href: Href) => boolean;

function go(exit: Exit, current: Record<string, string>, here: ScreenKey, onExit?: OnExit) {
  if (exit.kind === 'back') {
    if (router.canGoBack()) router.back();
    else router.replace('/');
    return;
  }
  // 경로 패턴 + params 로 이동. 패턴은 표에서 오는 문자열이라 Href 로 한 번만 바꾼다 (타입 있는 라우트가 다 생기면 P1-T5 에서 다시 봄)
  // 같은 화면 안에서 보기만 바꿀 때(탭·필터)는 받은 params 를 유지하고 바뀐 것만 덮는다 (ROUTING 원칙 3)
  const next = resolveParams(exit.params, current);
  const params = exit.to === here ? { ...current, ...next } : next;
  const href = { pathname: SCREENS[exit.to].route, params } as unknown as Href;
  if (onExit?.(exit, href)) return;
  if (exit.kind === 'replace') router.replace(href);
  else router.push(href);
}

type Props = {
  id: ScreenKey;
  // 화면별로 붙이는 칸 (예: 기록 draft 상태). 데이터 출처 아래에 그린다
  extra?: ReactNode;
  onExit?: OnExit;
};

export function ScreenStub({ id, extra, onExit }: Props) {
  const screen = SCREENS[id];
  // 배열로 온 값(같은 이름 여러 번)은 쉼표로 합쳐 보여준다
  const raw = useLocalSearchParams();
  const params = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : String(v ?? '')]),
  );

  return (
    // overlay(투명 모달)는 뒤 화면이 비쳐 글자가 겹치므로 기본 화면 배경과 같은 흰색을 깐다. P3 에서 토큰으로 바꾼다
    <SafeAreaView
      style={{ flex: 1, backgroundColor: screen.presentation === 'overlay' ? 'white' : undefined }}
      edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {/* 헤더를 숨겨 두어서(뼈대) 폰에서도 누를 수 있는 뒤로가기. 탭 화면엔 없음.
            갈 곳이 있는지는 누를 때 본다 — 그릴 때 계산하면 값이 갱신되지 않는다 */}
        {screen.presentation !== 'tab' ? <Button title="← 뒤로" onPress={() => go({ label: '← 뒤로', kind: 'back' }, params, id, onExit)} /> : null}
        <Text>{screen.specId} · {screen.presentation}</Text>
        <Text style={{ fontSize: 20, fontWeight: 'bold' }}>{screen.name}</Text>
        <Text>{screen.route}</Text>

        <Text style={{ fontWeight: 'bold' }}>받은 params</Text>
        <Text>{Object.keys(params).length ? JSON.stringify(params) : '없음'}</Text>

        <Text style={{ fontWeight: 'bold' }}>데이터 출처</Text>
        {screen.data.length === 0 ? <Text>없음</Text> : null}
        {screen.data.map((d, i) => (
          <Text key={`${i}-${d.detail}`}>
            [{VIA_LABEL[d.via]}] {d.detail}
            {d.missing ? ' (서버 미구현 → mock)' : ''}
          </Text>
        ))}

        {screen.notes?.length ? (
          <>
            <Text style={{ fontWeight: 'bold' }}>메모</Text>
            {screen.notes.map((n, i) => <Text key={`${i}-${n}`}>· {n}</Text>)}
          </>
        ) : null}

        {extra}

        {screen.placeholder3d ? (
          <View style={{ height: 120, borderWidth: 1, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' }}>
            <Text>3D 자리 (P5)</Text>
          </View>
        ) : null}

        <Text style={{ fontWeight: 'bold' }}>나가는 길</Text>
        {screen.exits.map((exit, i) => (
          <Button key={`${i}-${exit.label}`} title={exit.label} onPress={() => go(exit, params, id, onExit)} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
