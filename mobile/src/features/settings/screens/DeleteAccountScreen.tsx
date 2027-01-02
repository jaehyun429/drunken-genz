// /settings/account/delete — 탈퇴 확인 view (SET-01a). 로직은 useDeleteAccount. 시안 그림 없음 — 부품·토큰으로
import { ButtonRow, Header, InlineNotice, Result, Screen, ScreenScroll, Section, Surface, Txt } from '@/components';

import { useDeleteAccount } from '../useDeleteAccount';

// TODO(기획): 문구 전체, 그리고 공개한 기록·남의 카드에 남긴 질문·답변도 같이 지워지는지 (팀_질문 J-21 — 정해지면 여기 한 줄 추가)
const GONE = ['내 경험과 회차 기록', '받은 질문·담은 질문과 분석', '프로필과 알림 설정'];

export function DeleteAccountScreen() {
  const a = useDeleteAccount();
  return (
    <Screen>
      <Header title="회원 탈퇴" onBack={a.back} />
      <ScreenScroll gap={6}>
        {!a.available ? <Result title="지금은 여기서 탈퇴할 수 없어요" description="준비가 되면 이 화면에서 할 수 있어요" /> : null}
        {a.available ? (
          <>
            <Section title="탈퇴하면 사라져요" help="다시 가입해도 되돌릴 수 없어요">
              <Surface>
                {GONE.map((t) => (
                  <Txt key={t}>· {t}</Txt>
                ))}
              </Surface>
            </Section>
            <Section title="남겨 두고 싶은 기록이 있나요?" help="탈퇴하기 전에 PDF 로 내보낼 수 있어요">
              <ButtonRow secondary={{ label: '내 기록 내보내기', onPress: a.openExport }} />
            </Section>
            {a.opensWeb ? <InlineNotice text="탈퇴를 요청하는 웹 페이지가 열려요" /> : null}
            {a.error ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.error}</Txt> : null}
            <ButtonRow primary={{ label: a.deleting ? '탈퇴하는 중…' : '탈퇴하기', disabled: a.deleting, onPress: () => void a.deleteAccount() }} />
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
