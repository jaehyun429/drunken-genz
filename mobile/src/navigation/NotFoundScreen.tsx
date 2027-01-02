// 없는 주소 (ROUTING 3장). 배포 빌드에서 막는 개발용 주소(/dev/*, /_sitemap)도 이 화면
import { router } from 'expo-router';

import { Result, Screen, ScreenScroll } from '@/components';

export function NotFoundScreen() {
  return (
    <Screen>
      <ScreenScroll>
        <Result type="error" title="없는 화면이에요" action={{ label: '홈으로', onPress: () => router.replace('/') }} />
      </ScreenScroll>
    </Screen>
  );
}
