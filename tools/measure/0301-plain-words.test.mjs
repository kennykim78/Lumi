/**
 * `0301-plain-words` 잠금 — ★**꼴(SHAPES)이 활용형을 무는가**(`0317 §2-2 W7` · `§6 2`).
 *
 * ★왜 — 「흐르다」를 어간 「흐르」 한 음절 줄로 물었더니 ㄹ-불규칙 활용 **흘러·흐른·흐를·흐릅**을
 *   못 봤다(주석은 「흐릅니다」를 잡는다고 적었다 — 「릅」은 「르」와 **다른 음절**이다).
 *   「문이 열리다」도 `문이` 만 물어 **「문을 열어요」**를 못 봤다. ⇒ 「v2 0/451」은 **거짓 0** 이었다.
 *   문자열을 구조로 해석하는 코드의 전형 — **문법은 성공하고 의미가 틀린다**(예외 0 · 초록).
 *
 * ★잠금은 **합성 문장**으로 짠다(⛔팩 글자에 기대지 않는다 — 글자 커밋이 팩을 바꾸면 잠금이 따라 죽는다).
 *   팩 쪽은 **뮤테이션**으로만 본다: 한 셀 심으면 수가 1 늘고 · 지우면 되돌아온다.
 *
 * ⚠️안 보는 것: 사전 밖 비유 · 「흘리다」(다른 낱말 · 일부러 안 문다 — T2 가 잠근다) ·
 *   「사이」의 일상 용법 · 화면 조립 문자열.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, lexicon, cells, scan } from './0301-plain-words.mjs';

const shape = (word) => SHAPES.find((s) => s.word === word) || assert.fail(`꼴 「${word}」 없음`);

/* ★활용형 표 — 판정 `0317 §6 2` 가 적은 여섯. */
const FLOW_FORMS = ['흐르는 대로', '흐른 뒤', '흐를 거예요', '흐릅니다', '흘러가요', '흘렀어요'];

test('T1 — 「흐르다」 꼴이 활용형 여섯을 전부 문다', () => {
  const re = shape('흐르다').re;
  const missed = FLOW_FORMS.filter((s) => !re.test(s));
  assert.deepEqual(missed, [], `못 문 활용형 ${missed.length}/${FLOW_FORMS.length}: ${missed.join(' · ')}`);
});

test('T2 — 「흐르다」 꼴이 다른 낱말·합성어는 안 문다(대조군)', () => {
  const re = shape('흐르다').re;
  const neg = ['눈물을 흘려요', '땀을 흘리다', '물흐름', '실마리'];
  assert.deepEqual(neg.filter((s) => re.test(s)), []);
});

test('T3 — 「문이 열리다」 꼴이 「문을 열」도 문다', () => {
  const re = shape('문이 열리다').re;
  const pos = ['문이 열려요', '다음 문을 열어요', '문을  열면'];
  const missed = pos.filter((s) => !re.test(s));
  assert.deepEqual(missed, [], `못 문 꼴 ${missed.length}/${pos.length}: ${missed.join(' · ')}`);
  assert.equal(re.test('문장을 열거해요'), false, '「문장을」은 「문을」이 아니다');
});

test('T4 — 뮤테이션: 팩에 「흘러」 한 셀을 심으면 1 늘고 · 지우면 되돌아온다', () => {
  const lex = lexicon();
  const rows = cells();
  assert.ok(rows.length > 0, '팩이 비면 공허하다');
  const base = scan(lex, rows).hits.length;
  const planted = [...rows, { file: 'step.json', key: 'mutant.flow', text: '내가 정한 대로 흘러가요.' }];
  const withMut = scan(lex, planted);
  assert.equal(withMut.hits.length, base + 1, '심은 셀을 못 봤다 — 자가 죽었다');
  assert.ok(withMut.hits.some((h) => h.key === 'mutant.flow' && h.words.includes('흐르다')));
  assert.equal(scan(lex, planted.slice(0, -1)).hits.length, base, '지웠는데 안 돌아왔다');
});
