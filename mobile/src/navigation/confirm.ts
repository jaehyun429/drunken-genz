// 예/아니오 확인창 한 곳. 폰은 Alert, 웹은 브라우저 confirm (react-native-web 의 Alert 는 버튼을 못 띄움)
// 디자인된 다이얼로그가 오면 여기만 바꾼다 (P3)
import { Alert, Platform } from 'react-native';

type ConfirmOptions = { title: string; message?: string; ok: string; cancel: string };

export function confirm({ title, message, ok, cancel }: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    const ask = (globalThis as { confirm?: (text: string) => boolean }).confirm;
    return Promise.resolve(ask ? ask(message ? `${title}\n${message}` : title) : true);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancel, style: 'cancel', onPress: () => resolve(false) },
        { text: ok, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
