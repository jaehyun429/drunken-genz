// 개발용: 일부러 화면을 깨뜨려 앱 전체 에러 화면(AppErrorScreen)을 본다. 다시 시도하면 돌아온다
import { useState } from 'react';

import { TextButton } from '@/components';

export function CrashTest() {
  const [crash, setCrash] = useState(false);
  if (crash) throw new Error('개발용 에러 화면 확인');
  return <TextButton label="개발용 · 에러 화면 보기" onPress={() => setCrash(true)} />;
}
