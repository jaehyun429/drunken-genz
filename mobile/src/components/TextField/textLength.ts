// 글자 수 세기 — 서버·DB(char_length)와 같게 유니코드 글자 단위. TextInput 의 maxLength 는 UTF-16 이라 이모지 하나를 둘로 센다
export const countText = (text: string) => Array.from(text).length;

export const limitText = (text: string, max?: number) => (max === undefined || countText(text) <= max ? text : Array.from(text).slice(0, max).join(''));
