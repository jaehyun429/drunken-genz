// /user/[id] 뼈대 (개발 빌드에서만. 배포 빌드는 '볼 수 없는 글' — 서버 GET /profiles/{id} 가 아직 없음, TODO(소윤)). 내 id 면 내 프로필 탭으로 바꿔 보낸다 (ROUTING 4.6·6장)
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useSession } from '@/auth/session';
import { Header, Screen, ScreenScroll, Unavailable } from '@/components';
import { isMyUserId } from '@/navigation/redirects';
import { ScreenStub } from '@/navigation/ScreenStub';

export function UserStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useSession();
  if (id && isMyUserId(id, userId)) return <Redirect href="/profile" />;
  if (__DEV__) return <ScreenStub id="user" />;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen>
      <Header title="프로필" onBack={back} />
      <ScreenScroll>
        <Unavailable onBack={back} />
      </ScreenScroll>
    </Screen>
  );
}
