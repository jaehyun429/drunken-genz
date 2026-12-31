// 볼 수 없는 글 (ROUTING 6장: 404·403 → 화면 안에서 안내, redirect 안 함). 비공개·차단·삭제를 구분해 알려주지 않는다
// TODO(디자인): M-16 전용 시안이 없어 Result 로
import { Result } from './Result';

export function Unavailable({ onBack }: { onBack?: () => void }) {
  return <Result icon="lock" title="지금은 볼 수 없는 글이에요" action={onBack ? { label: '돌아가기', onPress: onBack } : undefined} />;
}
