// /user/[id] 뼈대. 내 id 면 내 프로필 탭으로 바꿔 보낸다 (ROUTING 4.6·6장)
import { Redirect, useLocalSearchParams } from 'expo-router';

import { useSession } from '@/auth/session';
import { isMyUserId } from '@/navigation/redirects';
import { ScreenStub } from '@/navigation/ScreenStub';

export function UserStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useSession();
  if (id && isMyUserId(id, userId)) return <Redirect href="/profile" />;
  return <ScreenStub id="user" />;
}
