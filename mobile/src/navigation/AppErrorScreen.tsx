// 화면을 그리다 에러가 나면 앱이 죽는 대신 보이는 화면 (ROUTING 6장, 01/02). 거는 곳은 app/_layout.tsx 한 곳
// 에러 내용은 개발 빌드에서만. 버튼·요청에서 난 에러(async)는 여기로 안 오고 각 화면이 문구로 보여준다
import type { ErrorBoundaryProps } from 'expo-router';

import { Result, Screen, ScreenScroll, Txt } from '@/components';

export function AppErrorScreen({ error, retry }: ErrorBoundaryProps) {
  return (
    <Screen>
      <ScreenScroll>
        <Result type="error" title="문제가 생겼어요" description="잠시 뒤 다시 시도해 주세요" action={{ label: '다시 시도', onPress: () => void retry() }} />
        {__DEV__ ? (
          <Txt variant="detailM" color="secondary">
            {String(error)}
            {error?.stack ? `\n\n${error.stack}` : ''}
          </Txt>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
