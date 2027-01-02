// /settings/account — 계정 view (SET-01). 로직은 useAccount
// 학교 메일 인증 줄은 기능이 생길 때까지 안 보여줌 (01/02 하영)
import { Header, LabeledText, ListRow, Screen, ScreenScroll, Section, Txt } from '@/components';

import { useAccount } from '../useAccount';

export function AccountScreen() {
  const a = useAccount();
  return (
    <Screen>
      <Header title="계정" onBack={a.back} />
      <ScreenScroll gap={6}>
        {a.email ? (
          <Section title="로그인 정보">
            <LabeledText label="이메일" values={[a.email]} />
          </Section>
        ) : null}
        <Section title="계정 관리">
          {a.signedIn ? <ListRow title={a.signingOut ? '로그아웃하는 중…' : '로그아웃'} accessibilityLabel="로그아웃" onPress={() => !a.signingOut && a.signOut()} /> : null}
          {a.canDeleteAccount ? <ListRow title="회원 탈퇴" accessibilityLabel="회원 탈퇴" onPress={() => !a.deleting && a.deleteAccount()} /> : null}
          {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
        </Section>
      </ScreenScroll>
    </Screen>
  );
}
