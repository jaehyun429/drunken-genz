// 로그아웃 때 들어온 링크 기억 (ROUTING 6장, 12/27) + 세션 상태 3가지
import { describe, expect, it } from '@jest/globals';

import { sessionStatus } from '@/auth/session';

import { hrefFromLink } from './linkDestination';

describe('세션 상태', () => {
  it('확인 중이면 세션 값과 상관없이 loading (가드를 정하지 않음)', () => {
    expect(sessionStatus({ loading: true, session: false })).toBe('loading');
    expect(sessionStatus({ loading: true, session: true })).toBe('loading');
    expect(sessionStatus({ loading: false, session: false })).toBe('signedOut');
    expect(sessionStatus({ loading: false, session: true })).toBe('signedIn');
    // P6: profile 을 못 읽음 ≠ 없음 → 온보딩 아님
    expect(sessionStatus({ loading: false, session: true, profileCheckFailed: true })).toBe('profileUnknown');
    expect(sessionStatus({ loading: false, session: false, profileCheckFailed: true })).toBe('signedOut');
  });
});

describe('링크 → 로그인 뒤 갈 주소', () => {
  it('웹 주소·앱 스킴·Expo Go 모두 앱 안 주소로 (쿼리 유지)', () => {
    expect(hrefFromLink('http://localhost:8081/archive')).toBe('/archive');
    expect(hrefFromLink('https://example.com/experience/00000000-0000-4000-8000-000000000000')).toBe(
      '/experience/00000000-0000-4000-8000-000000000000',
    );
    expect(hrefFromLink('drunkengenz://card/card-1?qa=qa-1')).toBe('/card/card-1?qa=qa-1');
    expect(hrefFromLink('exp://192.168.0.10:8081/--/question/q-1')).toBe('/question/q-1');
  });

  it('가드가 어차피 보내는 곳·홈·개발 런처는 기억 안 함', () => {
    for (const url of [
      'http://localhost:8081/',
      'http://localhost:8081',
      'drunkengenz://',
      'http://localhost:8081/welcome',
      'drunkengenz://login',
      'drunkengenz://reset-password?code=abc',
      'http://localhost:8081/onboarding/profile',
      'exp+drunken-genz://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081',
      'not a url',
    ]) {
      expect(hrefFromLink(url)).toBeNull();
    }
  });
});
