// 알림 → 화면 주소 (ROUTING 5장 표). 알림 종류별 이동은 이 파일 한 곳에만.
// 푸시 data = { notification_id, type, payload } (main 의 알림 코드 #40 기준). 로컬 알림도 같은 모양으로 만든다
// 5장 표를 바꾸면 이 파일과 deeplink.test.ts 를 같이 고친다

export type NotificationData = {
  notification_id?: string;
  type?: string;
  payload?: unknown;
};

const INBOX = '/notifications';

function str(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function seg(value: string): string {
  return encodeURIComponent(value);
}

// 알림을 눌렀을 때 갈 주소. 모르는 종류·모자란 payload 는 알림함으로 (ROUTING 5장 "모르는 type")
export function hrefForNotification(data: NotificationData | null | undefined): string {
  const payload = (data?.payload && typeof data.payload === 'object' ? data.payload : {}) as Record<string, unknown>;
  switch (data?.type) {
    case 'new_question':
    case 'answer':
    case 'helpful': {
      const experienceId = str(payload.experience_id);
      if (!experienceId) return INBOX;
      const qaId = str(payload.qa_id);
      return qaId ? `/card/${seg(experienceId)}?qa=${seg(qaId)}` : `/card/${seg(experienceId)}`;
    }
    case 'related_found': {
      // 여러 개여도 임시로 첫 질문 (ROUTING R-8)
      const ids = Array.isArray(payload.question_ids) ? payload.question_ids : [];
      const first = str(ids[0]);
      return first ? `/question/${seg(first)}` : INBOX;
    }
    case 'reminder': {
      const experienceId = str(payload.experience_id);
      return experienceId ? `/experience/${seg(experienceId)}/log/new` : INBOX;
    }
    case 'content_deleted': {
      // 글 삭제 안내 QA-05a (ROUTING v0.3.20)
      const reportId = str(payload.report_id);
      return reportId ? `/report/${seg(reportId)}` : INBOX;
    }
    case 'activity_new': {
      const activityId = str(payload.activity_id);
      return activityId ? `/activity/${seg(activityId)}` : INBOX;
    }
    case 'draft':
      return '/record';
    case 'saved':
      // 하루치를 합친 '오늘 N명에게…' → 내 경험이 닿은 곳 (01/02 하영 OK)
      return '/reach';
    // verification·커피챗·신고 알림: 알림함
    default:
      return INBOX;
  }
}
