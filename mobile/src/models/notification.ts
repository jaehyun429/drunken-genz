// 알림 설정 (notification_setting, 재현 db/001). 앱이 Supabase 에 직접 읽고 씀 (RLS notification_setting_all)
// 리마인드: 활동마다 요일·시각 (한국 시간 고정, 서버 notifications/service.py reminder_due)

// 요일 0=일 1=월 … 6=토 (서버는 7 도 일요일로 받지만 앱은 0~6 만 씀)
export type Reminder = { days: number[]; time: string };

export type NotificationSettings = {
  pushEnabled: boolean;
  // 분류 키 → 켬/끔. 없는 키는 켜짐 (서버 type_on)
  types: Record<string, boolean>;
  // experienceId → 리마인드
  reminders: Record<string, Reminder>;
  // 행이 아직 없으면 null (기본값으로 보여줌)
  updatedAt: string | null;
};
