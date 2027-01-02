// 기본 공개 범위 기기 저장 (B-24)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, it } from '@jest/globals';

import { createLocalPublishDefaultRepo } from './publishDefault';

beforeEach(() => AsyncStorage.clear());

describe('기본 공개 범위 (기기 저장)', () => {
  it('저장소를 새로 만들어도(앱을 껐다 켜도) 남고, 사람마다 따로, null 이면 지움', async () => {
    await createLocalPublishDefaultRepo().set({ userId: 'a', visibility: 'anonymous' });
    const again = createLocalPublishDefaultRepo();
    expect(await again.get('a')).toBe('anonymous');
    expect(await again.get('b')).toBeNull();
    await again.set({ userId: 'a', visibility: null });
    expect(await createLocalPublishDefaultRepo().get('a')).toBeNull();
  });

  it('모르는 값이 남아 있으면 없는 것으로', async () => {
    await AsyncStorage.setItem('publishDefault:a', '이상한 값');
    expect(await createLocalPublishDefaultRepo().get('a')).toBeNull();
  });
});
