// 로그아웃 상태에서 들어온 링크·딥링크 주소를 기억했다가 로그인 뒤 그 주소로 (ROUTING 6장, 12/27)
// 알림이 쓰는 장치(pendingDestination)를 그대로 쓴다 — 로그인 뒤 꺼내 이동하는 건 notificationRouting 한 곳
import * as Linking from 'expo-linking';
import { useEffect } from 'react';

import type { SessionStatus } from '@/auth/session';

import { rememberDestination } from './pendingDestination';

// 로그인 뒤에 다시 보낼 필요가 없는 곳 — 가드가 어차피 보내는 곳이거나, 로그인 없이 바로 열리는 곳(reset-password)이거나, 개발 도구
const NOT_REMEMBERED = new Set(['welcome', 'login', 'onboarding', 'reset-password', 'expo-development-client', '_sitemap']);
// http(s)·Expo Go(exp) 주소는 호스트가 서버, 앱 스킴(drunkengenz://card/1)은 호스트가 첫 경로 조각
const HOST_IS_SERVER = /^(https?|exps?)$/i;

// 링크 → 앱 안 주소 ("/card/card-1?qa=qa-1"). 기억할 필요 없으면 null. 순수 함수 (linkDestination.test.ts)
export function hrefFromLink(url: string): string | null {
  const m = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(\?[^#]*)?/i.exec(url);
  if (!m) return null;
  const [, scheme, host, rest, query = ''] = m;
  if (host === 'expo-development-client') return null;
  let path = HOST_IS_SERVER.test(scheme) ? rest : `/${host}${rest}`;
  path = path.replace(/^\/--(?=\/|$)/, ''); // Expo Go: exp://ip:8081/--/card/1
  path = path.replace(/\/+$/, '');
  if (!path || path === '/') return null;
  const first = path.split('/')[1];
  if (NOT_REMEMBERED.has(first)) return null;
  return `${path}${query === '?' ? '' : query}`;
}

// 앱을 켤 때 들어온 주소는 한 번만 본다 — 나중에 로그아웃했을 때 처음 주소를 다시 기억하지 않게
let initialChecked = false;

// 루트 레이아웃이 부른다. 세션이 정해진 뒤(loading 아님)에만 움직인다
export function useRememberLinkWhileSignedOut(status: SessionStatus): void {
  useEffect(() => {
    if (status === 'loading') return;
    if (!initialChecked) {
      initialChecked = true;
      // 로그인된 채로 켜졌으면 주소는 가드·라우터가 그대로 연다 → 기억할 것 없음
      if (status === 'signedOut') {
        void Linking.getInitialURL().then((url) => {
          const href = url ? hrefFromLink(url) : null;
          if (href) rememberDestination(href);
        });
      }
    }
    if (status !== 'signedOut') return;
    // 로그아웃 상태에서 앱이 켜진 채로 받은 링크
    const sub = Linking.addEventListener('url', ({ url }) => {
      const href = hrefFromLink(url);
      if (href) rememberDestination(href);
    });
    return () => sub.remove();
  }, [status]);
}
