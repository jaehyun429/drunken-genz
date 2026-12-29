// 알림 종류 → 안드로이드 채널 (서버 PR #40 의 channelId 규칙과 같아야 함)
import { describe, expect, it, jest } from '@jest/globals';

import { ANDROID_CHANNELS, DEFAULT_CHANNEL_ID, channelForType } from './androidChannels';

const fs = jest.requireActual<{ readFileSync: (path: string, encoding: 'utf8') => string }>('fs');
const path = jest.requireActual<{ resolve: (...parts: string[]) => string }>('path');

describe('안드로이드 채널', () => {
  it('서버 분류 7개 + default(기타)', () => {
    expect(ANDROID_CHANNELS.map((c) => c.id)).toEqual(['qa', 'recommend', 'reach', 'reminder', 'draft', 'verification', 'moderation', 'default']);
  });

  it('서버 NOTIFICATION_CATEGORIES 와 분류·종류가 같음 (서버가 채널을 늘리면 여기서 걸림)', () => {
    const py = fs.readFileSync(path.resolve('..', 'server', 'app', 'constants.py'), 'utf8');
    const block = /NOTIFICATION_CATEGORIES = \{([\s\S]*?)\n\}/.exec(py)![1];
    const server: Record<string, string[]> = {};
    for (const m of block.matchAll(/"(\w+)": \(([^)]*)\)/g)) server[m[1]] = [...m[2].matchAll(/"(\w+)"/g)].map((x) => x[1]);
    const app = Object.fromEntries(ANDROID_CHANNELS.filter((c) => c.id !== DEFAULT_CHANNEL_ID).map((c) => [c.id, [...c.types]]));
    expect(app).toEqual(server);
  });

  it('아는 종류는 분류 채널, 모르는 종류·없음은 default', () => {
    expect(channelForType('answer')).toBe('qa');
    expect(channelForType('saved')).toBe('reach');
    expect(channelForType('write_restricted')).toBe('moderation');
    expect(channelForType('coffeechat_request')).toBe(DEFAULT_CHANNEL_ID);
    expect(channelForType(undefined)).toBe('default');
  });
});
