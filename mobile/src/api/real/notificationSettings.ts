// 알림 설정 real — Supabase notification_setting·push_device (재현 db/001·002). 내 행만, Claude 안 부름
// 행이 없을 수 있음 (가입 때 안 만듦) → 읽기는 maybeSingle, 쓰기는 upsert(user_id)
import { toNotificationSettings, withReminder, withType, type NotificationSettingRow } from '../dbMappers';
import type { NotificationSettingsRepo } from '../repositories';
import type { Json } from '@/types/supabase';

import { getDb, unwrapDb, unwrapDbMaybe, type Db } from '../supabase';

const COLUMNS = 'push_enabled, types, reminders, updated_at';
type Cols = Pick<NotificationSettingRow, 'push_enabled' | 'types' | 'reminders' | 'updated_at'>;

export function createRealNotificationSettingsRepo(db: () => Db = getDb): NotificationSettingsRepo {
  return {
    async get(userId) {
      const row = unwrapDbMaybe<Cols>(await db().from('notification_setting').select(COLUMNS).eq('user_id', userId).maybeSingle());
      return toNotificationSettings(row);
    },
    // jsonb 한 키만 바꾸려고 읽고 → 합치고 → upsert. 내 행이라 동시에 쓰는 곳은 이 앱뿐 (다른 폰에서 동시에 고치면 나중 것이 이김)
    async setReminder({ userId, experienceId, reminder }) {
      const row = unwrapDbMaybe<Cols>(await db().from('notification_setting').select(COLUMNS).eq('user_id', userId).maybeSingle());
      const reminders = withReminder(row?.reminders, experienceId, reminder);
      const saved = unwrapDb(
        await db()
          .from('notification_setting')
          .upsert({ user_id: userId, reminders, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
          .select(COLUMNS)
          .single(),
      );
      return toNotificationSettings(saved);
    },
    async update({ userId, pushEnabled, type }) {
      const write: { user_id: string; updated_at: string; push_enabled?: boolean; types?: Record<string, Json> } = { user_id: userId, updated_at: new Date().toISOString() };
      if (pushEnabled !== undefined) write.push_enabled = pushEnabled;
      if (type) {
        const row = unwrapDbMaybe<Cols>(await db().from('notification_setting').select(COLUMNS).eq('user_id', userId).maybeSingle());
        write.types = withType(row?.types, type.key, type.on);
      }
      const saved = unwrapDb(await db().from('notification_setting').upsert(write, { onConflict: 'user_id' }).select(COLUMNS).single());
      return toNotificationSettings(saved);
    },
    async removeDevice({ userId, deviceId }) {
      const { error } = await db().from('push_device').delete().eq('user_id', userId).eq('device_id', deviceId);
      if (error) unwrapDb({ data: null, error });
    },
  };
}
