import { describe, expect, it } from '@jest/globals';

import { toNotificationSettings, withType } from '@/api/dbMappers';

import { SETTING_CATEGORIES, isTypeOn } from './categories';

describe('알림 설정 분류', () => {
  it('설정에 보이는 분류 — 기타·증빙 빼고 서버 분류 순서', () => {
    expect(SETTING_CATEGORIES.map((c) => c.key)).toEqual(['qa', 'recommend', 'reach', 'reminder', 'draft', 'moderation']);
  });

  it('이름은 시안 NOTI-02 그대로 (안드로이드 채널 이름도 같음), 설명이 빠진 분류 없음', () => {
    expect(SETTING_CATEGORIES.map((c) => c.label)).toEqual(['질문/답변', '추천 경험', '내 경험이 닿은 곳', '진행 중 활동 리마인드', '미뤄둔 경험', '신고·이용 제한']);
    expect(SETTING_CATEGORIES.every((c) => c.help)).toBe(true);
  });

  it('없는 키 = 켬, false 만 끔', () => {
    expect(isTypeOn({}, 'qa')).toBe(true);
    expect(isTypeOn({ qa: false }, 'qa')).toBe(false);
  });

  it('끄면 false, 켜면 키를 지움 — 다른 키는 그대로', () => {
    expect(withType({ reach: false }, 'qa', false)).toEqual({ reach: false, qa: false });
    expect(withType({ reach: false, qa: false }, 'qa', true)).toEqual({ reach: false });
    expect(withType(null, 'qa', true)).toEqual({});
  });

  it('행이 없으면 기본값, types 의 글자 아닌 값은 뺌', () => {
    expect(toNotificationSettings(null)).toEqual({ pushEnabled: true, types: {}, reminders: {}, updatedAt: null });
    expect(toNotificationSettings({ push_enabled: false, types: { qa: false, x: 'y' }, reminders: {}, updated_at: 't' }).types).toEqual({ qa: false });
  });
});
