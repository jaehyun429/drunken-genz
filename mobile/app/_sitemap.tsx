// 라우터가 자동으로 만드는 전체 주소 목록. 배포 빌드에서는 없는 주소처럼 (ROUTING 6장, 01/02) — 이 파일이 없으면 링크로 열린다
import { Sitemap } from 'expo-router';

import { NotFoundScreen } from '@/navigation/NotFoundScreen';

export default function SitemapRoute() {
  return __DEV__ ? <Sitemap /> : <NotFoundScreen />;
}
