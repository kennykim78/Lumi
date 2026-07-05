/**
 * locale/ko/nameMap unit tests (node --test) — strokes contract (승격 후):
 * KR 은 한글 자모 획수 기반 성명 수리(4격)를 지원한다(supportsName=true,
 * nameMode='strokes'). 이름 문자열→획수 배열 변환은 이 로케일 모듈 소유(불변 #1),
 * 엔진(numerology)은 숫자만 본다. nameToDigits(피타고라스 default)는 하위호환 스텁 유지.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nameToDigits,
  supportsName,
  nameMode,
  nameToStrokes,
  strokeGrids,
} from './nameMap.js';

test('ko nameMap: strokes 모드로 승격(supportsName=true·nameMode=strokes)', () => {
  assert.equal(supportsName, true);
  assert.equal(nameMode, 'strokes');
});

test('ko nameMap: nameToStrokes 한글 음절별 자모 획수 합(결정론)', () => {
  // 김(ㄱ1+ㅣ1+ㅁ3=5)·하(ㅎ3+ㅏ2=5)·늘(ㄴ1+ㅡ1+ㄹ3=5)
  assert.deepEqual(nameToStrokes('김하늘'), [5, 5, 5]);
  // 재호출 동일(순수·rng0)
  assert.deepEqual(nameToStrokes('김하늘'), nameToStrokes('김하늘'));
});

test('ko nameMap: 비한글 문자는 skip(graceful)', () => {
  assert.deepEqual(nameToStrokes('John'), []); // 전부 비한글 → 빈 배열
  assert.deepEqual(nameToStrokes('김a늘'), [5, 5]); // 라틴 'a' skip
  assert.deepEqual(nameToStrokes(''), []);
});

test('ko nameMap: strokeGrids 4격(원·형·이·정)', () => {
  // 성1(김=5)+명2(하5·늘5): 원격=명합10, 형격=성+명첫10, 이격=성+명끝10, 정격=전체15
  assert.deepEqual(strokeGrids([5, 5, 5]), { won: 10, hyeong: 10, i: 10, jeong: 15 });
});

test('ko nameMap: nameToDigits 는 피타고라스 default 스텁 유지(하위호환)', () => {
  // strokes 모드에서 피타고라스 경로는 미사용이나, vi 와 동일 default 시그니처 보존.
  assert.deepEqual(nameToDigits('홍길동'), { all: [], vowels: [] });
});
