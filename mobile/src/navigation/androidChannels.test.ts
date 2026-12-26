// 알림 종류 → 안드로이드 채널 (서버 PR #40 의 channelId 규칙과 같아야 함)
import { describe, expect, it } from '@jest/globals';

import { ANDROID_CHANNELS, DEFAULT_CHANNEL_ID, channelForType } from './androidChannels';

describe('안드로이드 채널', () => {
  it('분류 6개 + default(기타)', () => {
    expect(ANDROID_CHANNELS.map((c) => c.id)).toEqual(['qa', 'recommend', 'reach', 'reminder', 'draft', 'verification', 'default']);
  });

  it('아는 종류는 분류 채널, 모르는 종류·없음은 default', () => {
    expect(channelForType('answer')).toBe('qa');
    expect(channelForType('saved')).toBe('reach');
    expect(channelForType('coffeechat_request')).toBe(DEFAULT_CHANNEL_ID);
    expect(channelForType(undefined)).toBe('default');
  });
});
