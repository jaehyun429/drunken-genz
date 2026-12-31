// 없는 주소 (ROUTING 3장)
import { router } from 'expo-router';

import { Result, Screen, ScreenScroll } from '@/components';

export default function NotFound() {
  return (
    <Screen>
      <ScreenScroll>
        <Result type="error" title="없는 화면이에요" action={{ label: '홈으로', onPress: () => router.replace('/') }} />
      </ScreenScroll>
    </Screen>
  );
}
