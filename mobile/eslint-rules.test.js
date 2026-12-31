const { RuleTester } = require('eslint');

const { rules } = require('./eslint-rules');

const tester = new RuleTester({ languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } } });

tester.run('no-hardcoded-style', rules['no-hardcoded-style'], {
  valid: [
    '<View style={{ padding: primitive.spacing[4], color: token.text.primary, flex: 1, width: 40 }} />',
    '<View style={{ margin: 0, backgroundColor: "transparent" }} />',
    'router.push("#comment")',
  ],
  // 파일마다 한 줄 (개수)
  invalid: [
    ['<Text style={{ color: "#1F1F23", fontSize: 16 }} />', 1, 1],
    ['<Text style={{ color: on ? "#fff" : WIRE.ink }} />', 1, 0],
    ['<Text style={{ color: "white", fontWeight: "600" }} />', 1, 1],
    ['<View style={{ marginTop: -8, borderTopLeftRadius: 16, backgroundColor: "rgba(0,0,0,0.35)" }} />', 1, 2],
  ].map(([code, colors, sizes]) => ({ code, errors: [{ messageId: 'found', data: { colors, sizes } }] })),
});
