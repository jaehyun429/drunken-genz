// "앞으로 쓰는 모든 글에 같은 공개 범위" 임시 저장 — 이 기기에만 (AsyncStorage, 01/02 하영). 앱을 꺼도 남지만 기기를 바꾸면 안 따라감
// TODO(소윤): DB 칸이 생기면 real/publishDefault.ts 로 바꾸고 이 파일은 지움 (명세_차이 B-24)
import AsyncStorage from '@react-native-async-storage/async-storage';

import { VISIBILITIES, type Visibility } from '@/models';

import type { PublishDefaultRepo } from '../repositories';

// 한 폰에서 계정을 바꿔도 섞이지 않게 사람마다 따로
const keyOf = (userId: string) => `publishDefault:${userId}`;

export function createLocalPublishDefaultRepo(): PublishDefaultRepo {
  return {
    async get(userId) {
      const saved = await AsyncStorage.getItem(keyOf(userId));
      return (VISIBILITIES as readonly (string | null)[]).includes(saved) ? (saved as Visibility) : null;
    },
    async set({ userId, visibility }) {
      if (visibility) await AsyncStorage.setItem(keyOf(userId), visibility);
      else await AsyncStorage.removeItem(keyOf(userId));
    },
  };
}
