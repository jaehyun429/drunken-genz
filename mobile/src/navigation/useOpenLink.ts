// 웹 페이지를 폰 브라우저로 열기 (약관·처리방침·계정 삭제 요청). 못 열면 화면에 보일 문구
import { useState } from 'react';
import { Linking } from 'react-native';

export function useOpenLink() {
  const [failed, setFailed] = useState(false);
  const open = (url: string) => {
    setFailed(false);
    Linking.openURL(url).catch(() => setFailed(true));
  };
  // TODO(기획): 문구 임시
  return { open, error: failed ? '페이지를 못 열었어요. 잠시 뒤 다시 해 주세요' : null };
}
