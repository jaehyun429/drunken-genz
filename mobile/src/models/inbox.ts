// 알림함 한 줄 (notification, 재현 db/001·005). 앱은 read 만 바꿀 수 있음 (grant update (read), db/002)
export type InboxItem = {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  // 같은 묶음 키(같은 카드·같은 날 등)로 쌓인 수
  count: number;
  read: boolean;
  createdAt: string;
  // 내 활동 이름 (new_question·reminder 처럼 payload.experience_id 가 내 경험일 때만, 앱이 따로 읽어 붙임)
  activityName: string | null;
};
