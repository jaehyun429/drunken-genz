// /report/[id] — 글 삭제 안내 view (QA-05a). 삭제 알림(content_deleted)을 누르면 열림. 누가 신고했는지는 보여주지 않음
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorText, isAppError } from '@/api';
import { Box, Hint, ScreenHeader, WIRE } from '@/ui/wire';

import { qaWriteErrorText } from '../format';
import { useDeletedReport } from '../hooks';

export function DeletedReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useDeletedReport(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/notifications' as Href));
  const r = q.data;
  const until = r?.restrictedUntil ? qaWriteErrorText({ code: 'WRITE_RESTRICTED', details: { until: r.restrictedUntil } }, 'ask') : null;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title="글이 삭제됐어요" onBack={back} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {q.isPending ? <Text>불러오는 중…</Text> : null}
        {q.error ? <Hint>{isAppError(q.error) && q.error.code === 'NOT_FOUND' ? '볼 수 없는 안내예요' : errorText(q.error)}</Hint> : null}
        {r ? (
          <>
            <Text style={{ color: WIRE.ink }}>신고 검토 결과 아래 {r.targetType === 'qa_answer' ? '답변' : '질문'}이 삭제됐어요</Text>
            <Box soft>
              <Text style={{ color: WIRE.ink }}>{r.content}</Text>
            </Box>
            <Text style={{ color: WIRE.ink }}>삭제 사유 · {r.reason ?? '운영 정책 위반'}</Text>
            {/* POL-16: 인정된 신고 3회면 7일 글쓰기 제한 */}
            <Text style={{ color: WIRE.ink }}>지금 인정된 신고 {r.strikes}회 · 3회가 되면 7일 동안 질문과 답변을 남길 수 없어요</Text>
            {until ? <Hint>{until}</Hint> : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
