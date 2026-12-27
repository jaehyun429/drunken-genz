// /login — 이메일 로그인·가입 view (P2-A). 로직은 useEmailAuth — 디자인(P3)이 오면 이 파일만 갈아엎는다
// 가입 = 같은 화면 안의 분기 (ROUTING 2장). 카카오는 기획 결정 뒤. 개발용 자동 로그인(devLogin)은 개발 패널에 그대로
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SessionPanel } from '@/auth/SessionPanel';
import { PASSWORD_MIN } from '@/constants/limits';
import { Box, Field, Hint, LinkText, ScreenHeader, WIRE, WireButton } from '@/ui/wire';

import { useEmailAuth } from '../useEmailAuth';

export function LoginScreen() {
  const a = useEmailAuth();
  const isLogin = a.mode === 'login';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: WIRE.white }} edges={['top', 'bottom']}>
      <ScreenHeader title={isLogin ? '로그인' : '가입하기'} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {a.checkEmailSentTo ? (
          <Box soft>
            <Text style={{ fontSize: 17, fontWeight: '700', color: WIRE.ink }}>확인 메일을 보냈어요</Text>
            <Text style={{ color: WIRE.ink }}>{a.checkEmailSentTo} 메일함에서 확인 링크를 누른 뒤, 여기로 돌아와 로그인해 주세요.</Text>
            <Text style={{ fontSize: 13, color: WIRE.sub }}>링크를 누르면 빈 페이지가 떠도 확인은 끝난 거예요.</Text>
            <View style={{ flexDirection: 'row' }}>
              <WireButton title="로그인하러 가기" onPress={a.backToLogin} />
            </View>
          </Box>
        ) : (
          <>
            <Text style={{ color: WIRE.sub }}>{isLogin ? '가입한 이메일로 로그인해요' : '이메일과 비밀번호로 가입해요'}</Text>
            <Field
              value={a.email}
              onChangeText={a.setEmail}
              placeholder="이메일"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              invalid={!!a.problems.email}
            />
            {a.problems.email ? <Hint>{a.problems.email}</Hint> : null}
            <Field
              value={a.password}
              onChangeText={a.setPassword}
              placeholder={isLogin ? '비밀번호' : `비밀번호 (${PASSWORD_MIN}자 이상)`}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={isLogin ? 'password' : 'new-password'}
              textContentType={isLogin ? 'password' : 'newPassword'}
              invalid={!!a.problems.password}
              onSubmitEditing={() => void a.submit()}
            />
            {a.problems.password ? <Hint>{a.problems.password}</Hint> : null}
            {a.errorText ? <Hint>{a.errorText}</Hint> : null}
            {a.suggestLogin ? <LinkText title="로그인으로 바꾸기 ›" onPress={a.switchMode} /> : null}
            <View style={{ flexDirection: 'row' }}>
              <WireButton title={a.submitting ? '보내는 중…' : isLogin ? '로그인' : '가입하기'} disabled={a.submitting} onPress={() => void a.submit()} />
            </View>
            <LinkText title={isLogin ? '처음이에요 · 가입하기 ›' : '이미 가입했어요 · 로그인 ›'} onPress={a.switchMode} />
          </>
        )}
        {__DEV__ ? (
          <View style={{ marginTop: 32, gap: 6 }}>
            <Text style={{ fontSize: 12, color: WIRE.sub }}>개발용</Text>
            <SessionPanel />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
