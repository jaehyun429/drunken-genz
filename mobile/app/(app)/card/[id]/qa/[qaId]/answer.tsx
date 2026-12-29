// 옛 답하기 주소 (ROUTING v0.3.20 6장) — 알림 딥링크 호환용. 카드 화면 안 답변 쓰기 상태로 replace
import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

export default function Screen() {
  const { id, qaId } = useLocalSearchParams<{ id: string; qaId: string }>();
  return <Redirect href={{ pathname: '/card/[id]', params: { id, answerTo: qaId } } as unknown as Href} />;
}
