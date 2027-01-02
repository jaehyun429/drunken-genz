// 알림 설정 mock — 메모리에만. 처음엔 행 없음(기본값)
import type { NotificationSettings } from '@/models';

import { toNotificationSettings, withReminder, withType } from '../dbMappers';
import type { NotificationSettingsRepo } from '../repositories';

import { mockDelay } from './config';

export function createMockNotificationSettingsRepo(): NotificationSettingsRepo {
  let current: NotificationSettings = toNotificationSettings(null);
  return {
    async get() {
      await mockDelay();
      return current;
    },
    async setReminder({ experienceId, reminder }) {
      await mockDelay();
      const reminders = withReminder(current.reminders, experienceId, reminder);
      current = toNotificationSettings({ push_enabled: current.pushEnabled, types: current.types, reminders, updated_at: new Date().toISOString() });
      return current;
    },
    async update({ pushEnabled, type }) {
      await mockDelay();
      current = toNotificationSettings({
        push_enabled: pushEnabled ?? current.pushEnabled,
        types: type ? withType(current.types, type.key, type.on) : current.types,
        reminders: current.reminders,
        updated_at: new Date().toISOString(),
      });
      return current;
    },
    async removeDevice() {
      await mockDelay();
    },
  };
}
