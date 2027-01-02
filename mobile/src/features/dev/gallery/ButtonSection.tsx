import { Fragment } from 'react';

import { BottomCta, Button, TextButton, type ButtonSize, type ButtonVariant } from '@/components';

import { Group, LONG, noop, Row } from './Group';

const VARIANTS: ButtonVariant[] = ['filled', 'clear', 'outline'];
const SIZES: ButtonSize[] = ['large', 'medium', 'small'];

export function ButtonSection() {
  return (
    <>
      {SIZES.map((size) => (
        <Group key={size} title={`Button ${size}`} note="피그마 103:3805 · 기본 / 눌림">
          <Row>
            {VARIANTS.map((variant) => (
              <Fragment key={variant}>
                {[false, true].map((pressed) => (
                  <Fragment key={String(pressed)}>
                    <Button label="Button" leftIcon="chevron-left" rightIcon="chevron-right" variant={variant} size={size} forcePressed={pressed} onPress={noop} />
                    <Button icon="chevron-left" accessibilityLabel="아이콘만" variant={variant} size={size} forcePressed={pressed} onPress={noop} />
                  </Fragment>
                ))}
              </Fragment>
            ))}
          </Row>
        </Group>
      ))}
      <Group title="Button accent" note="피그마 100:3243 · 기본 / 눌림 / 비활성(임시)">
        <Row>
          <Button label="Button" leftIcon="plus" rightIcon="plus" variant="accent" onPress={noop} />
          <Button label="Button" leftIcon="plus" rightIcon="plus" variant="accent" forcePressed onPress={noop} />
          <Button label="기록 추가하기" leftIcon="plus" variant="accent" disabled onPress={noop} />
        </Row>
      </Group>
      <Group title="비활성 · 불러오는 중" note="TODO(디자인) M-16 임시">
        <Row>
          {VARIANTS.map((variant) => (
            <Fragment key={variant}>
              <Button label="비활성" variant={variant} size="medium" disabled onPress={noop} />
              <Button label="저장하는 중" variant={variant} size="medium" loading onPress={noop} />
            </Fragment>
          ))}
        </Row>
      </Group>
      <Group title="Bottom CTA" note="피그마 119:409 · 119:417">
        <BottomCta primary={{ label: '다음', onPress: noop }} />
        <BottomCta primary={{ label: '다음', onPress: noop }} secondary={{ label: '저장하기', onPress: noop }} />
      </Group>
      <Group title="Text Button" note="피그마 119:404 · 기본 / 비활성(임시)">
        <TextButton label="자세히 보기" showChevron onPress={noop} />
        <TextButton label="건너뛰기" disabled onPress={noop} />
      </Group>
      <Group title="긴 글자">
        <Button label={LONG} leftIcon="plus" onPress={noop} />
        <TextButton label={LONG} showChevron onPress={noop} />
      </Group>
    </>
  );
}
