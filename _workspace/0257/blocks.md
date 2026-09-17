
═══ tools/comp-reimport.test.mjs:135  ⛔안 물린 통: a · off · ret ═══
118| test('R3-b ★★예측·니들은 **정본별**이다 — 다른 정본 것은 「틀림」이 아니라 **대상 밖**(`0256` 실물)', async () => {
119|   /* ⚠️실물: `--canon=live-Lumi-v2.dc.html` 로 돌렸더니 **맞음 0 · 틀림 9** 가 나왔고 아홉 줄이 전부
120|    *   「`1d`·`5a`·`14d` … 가 새 스냅샷에 없다」였다 — 그 아트보드는 **Yeona 정본**의 것이라 v2 에 없는 게 당연하다.
121|    *   ★틀린 것은 도착이 아니라 **자의 범위**였다. 같은 회차에 니들도 같은 병을 앓았다(`R6b` 가 「되돌아갔다」로 찍혔다). */
122|   const preds = [
123|     { id: 'Y', art: '14b', what: 'Yeona 것', gone: ['a'], came: ['b'] },                      // canon 미기재 = 기본 Yeona
124|     { id: 'V', art: '6a', what: 'v2 것', canon: 'live-Lumi-v2.dc.html', gone: ['c'], came: ['d'] },
125|   ];
126|   assert.deepEqual(activePredictions(preds, CANON).map((p) => p.id), ['Y'], '★기본값이 Yeona 가 아니면 옛 항목의 뜻이 바뀐다');
127|   assert.deepEqual(offCanonPredictions(preds, CANON).map((p) => p.id), ['V']);
128|   assert.deepEqual(activePredictions(preds, 'live-Lumi-v2.dc.html').map((p) => p.id), ['V']);
129|   assert.deepEqual(offCanonPredictions(preds, 'live-Lumi-v2.dc.html').map((p) => p.id), ['Y']);
130|   /* ★활성 + 대상 밖 + 은퇴 = 전체 — 어느 통으로도 안 새야 「대상 밖」이 은퇴로 뭉개지지 않는다. */
131|   for (const canon of [CANON, 'live-Lumi-v2.dc.html']) {
132|     const a = activePredictions(PREDICTIONS, canon).length;
133|     const off = offCanonPredictions(PREDICTIONS, canon).length;
134|     const ret = PREDICTIONS.filter((p) => p.retired).length;
135|     assert.equal(a + off + ret, PREDICTIONS.length, `★통 셋의 합이 전체가 아니다 — ${canon}`);
136|   }
137|   /* ⓑ 니들 대장은 **Yeona 정본**을 보고 쓰였다 — 그 사실이 상수로 서 있어야 「안 돌린다」 판정이 선다. */
138|   const rp = await import('./request-probe.mjs');
139|   assert.match(rp.SNAPSHOT, /live-Yeona-Redesign\.dc\.html$/, '★니들 대장의 정본이 바뀌었다 — 건너뜀 판정을 다시 보라');
140|   assert.notEqual(rp.SNAPSHOT.split('/').pop(), 'live-Lumi-v2.dc.html');
141| });
142| 

═══ tools/measure/0218-crosscheck.test.mjs:78  ⛔안 물린 통: outside ═══
75| test('X6 — 갈래 항등 — ⓒ 를 먼저 빼고 나머지를 센다', () => {
76|   const r = crosscheck();
77|   const rows = collectionRows();
78|   assert.equal(r.outside.length + rows.filter((x) => !NOT_A_CHAPTER.includes(x.ch)).length, rows.length,
79|     'ⓒ + 장 행 이 전체 행과 안 맞는다');
80|   for (const x of r.outside) assert.ok(NOT_A_CHAPTER.includes(x.ch), `ⓒ 아닌 것이 ⓒ 로 갔다: ${x.ch}`);
81|   // ⓐ 는 둘로 갈려 있어야 한다(뭉치면 「지어냈다」로 읽힌다).
82|   for (const x of r.a) assert.equal(typeof x.elsewhere, 'boolean');
83| });
84| 
85| /* ★★**전제를 실측으로 박아 두면, 그 실측이 고쳐지는 날 시험이 거짓말한다**(2026-09-10 · `0220` 조건 3-b).
86|  *
87|  * 옛 판은 「모음에 없는 장이 **하나는 있다**(실측 10장)」를 전제로 깔았다. `0220` 도착본이 그 10장 줄을
88|  * 실제로 **채우자** 전제가 깨졌다 — 개선이 시험을 빨갛게 만든 것이다.
89|  * ⇒ ★**들 것은 「지금 빠진 장이 있다」가 아니라 「빠져도 보인다」**이고, 그 성질은 **뮤테이션**으로 든다.
90|  *   (`count-locks L1` 과 같은 규율: 정상적으로 일하면 움직이는 수를 잠그지 않는다.) */

═══ tools/measure/0218-report.test.mjs:50  ⛔안 물린 통: seen ═══
48| test('P4 — 도달 항등 — 닿은 것 + 안 닿은 것 = 팩 갈래', () => {
49|   const m = measure(N);
50|   assert.equal(m.seen.size + m.unmet.length, m.all.length);
51|   assert.equal(m.all.length, Object.keys(PACK).length);
52|   // 닿은 키는 전부 팩에 있는 키다(자가 키를 만들지 않았다).
53|   for (const k of m.seen.keys()) assert.ok(k in PACK, `팩에 없는 키가 닿았다: ${k}`);
54| });
55| 
56| /* ★★**이 회차의 산출이 다음 회차에 처분됐다** (`0220` §1-④ · 조건 2).
57|  *   `0218` 은 「미충족 = `{r_relation}` 1·2·3」을 냈고, 감독이 그 셋을 **지우고 밴드 id 다섯**을 넣었다.
58|  *   ⇒ 옛 세 키는 이제 팩에 **없다**. 이 자(0218 슬롯)로 재면 `{r_relation}` 은 여전히 「못 얻음」이라
59|  *   0 줄을 내므로 **다섯이 통째로 안 닿는다** — 그건 결함이 아니라 **이 자가 낡은 것**이다.
60|  *   ★새 잣대는 `0220-report-golden`(36/36)이고 `0220-copy.test G1` 이 든다.
61|  *   ⛔여기서 「닿았다」로 고쳐 적지 않는다 — **낡았다는 사실 자체**를 잠근다. */

═══ tools/measure/0220-copy.test.mjs:199  ⛔안 물린 통: seen ═══
194| test('G1 — ★리포트 면 **36/36 닿음** · 구멍 0 · ⓐ 0', () => {
195|   const m = measure(N);
196|   /* ★분모 36 은 **팩에서** 잠근다(위 `C2`·`C3` 와 같은 자리) — 훑은 결과(`m.all`)를 절대수로
197|    *   잠그면 `count-locks` 의 「소음위험」에 걸린다. 여기서 들 것은 **도달의 항등**이다. */
198|   assert.equal(Object.keys(PACK).length, m.all.length, '팩과 자가 보는 분모가 다르다');
199|   assert.equal(m.seen.size + m.unmet.length, m.all.length, '도달 항등이 깨졌다');
200|   assert.deepEqual(m.unmet, [], '안 닿은 갈래가 있다');
201|   assert.equal(m.gaps.size, 0, '★갈래는 있는데 문장이 없는 자리가 남았다');
202|   // `0218` 의 구멍(`favor === null`)이 메워졌다는 것을 **양방향**으로 본다.
203|   const nullRows = m.rows.filter((r) => r.trace.today.favor === null);
204|   assert.ok(nullRows.length > 0, '`favor === null` 판이 표본에 없다 — 이 시험이 공허하다');
205| });
206| 

═══ tools/measure/0224-tarot.test.mjs:42  ⛔안 물린 통: sampleOnly ═══
40| test('T2 — ★★**항등이 닫힌다**: 도달 + 구조 + 표본 + 못 잼 = 176', () => {
41|   const r = A();
42|   assert.equal(r.met.length + r.structural.length + r.sampleOnly.length, r.all.length,
43|     `안 닫힌다 — 도달 ${r.met.length} + 구조 ${r.structural.length} + 표본 ${r.sampleOnly.length}`);
44|   /* ★분모는 **구조에서** 온다(22 × 2 × 4) — 176 을 숫자로 박으면 `ontology` 가 움직일 때 거짓이 된다.
45|    *   그 항등은 `T1` 이 든다. 여기서는 **키 공간과 같다**까지만. */
46|   assert.equal(r.all.length, keySpace().length);
47|   // 세 갈래가 서로 안 겹친다(뭉치면 답이 거짓이다).
48|   const s = new Set(r.structural);
49|   for (const k of r.met) assert.equal(s.has(k), false, `${k} 가 도달이면서 구조 미도달이다`);
50| });
51| 

═══ tools/measure/0224-tarot.test.mjs:99  ⛔안 물린 통: g1 · g2 ═══
92| test('T6 — `today` 면에서 `core` 로 가는 길 **셋의 합이 맞는다**(이름이 모자라지 않다)', () => {
93|   const g1 = MAJORS.filter((c) => c.theme.primary === 'flow');
94|   const g2 = MAJORS.filter((c) => c.theme.primary !== 'flow' && !FACE_AXES.today.includes(c.theme.primary)
95|     && c.theme.secondary === 'flow');
96|   const g3 = MAJORS.filter((c) => !FACE_AXES.today.includes(c.theme.primary)
97|     && !FACE_AXES.today.includes(c.theme.secondary));
98|   const core = MAJORS.filter((c) => themeFor(c, 'today').axis === 'core');
99|   assert.equal(g1.length + g2.length + g3.length, core.length, '★합이 안 맞는다 — 길에 이름이 하나 모자라다');
100|   // ★08장 §5 가 적은 폴백 셋과 ③ 이 **정확히 같다**(§5 는 틀리지 않았다).
101|   assert.deepEqual(g3.map((c) => c.number).sort((a, b) => a - b), [5, 11, 15]);
102| });
103| 

═══ tools/measure/0226-guard.test.mjs:69  ⛔안 물린 통: bWithNote · bNoNote ═══
62| test('A1 — ★인구조사가 **비어 있지 않고** 통이 전체를 덮는다(항등)', () => {
63|   const { rows, files } = census();
64|   assert.ok(files > 10, `잠금 파일 ${files} — 스캔이 비었으면 아래가 공허하다`);
65|   assert.ok(rows.length > 0, '절대수 단언이 0 — 정규식이 죽었다');
66|   const s = split(rows);
67|   const sum = s.invariant.length + s.synthetic.length + s.a.length + s.b.length + s.split1.length + s.split2.length;
68|   assert.equal(sum, rows.length, '★통이 전체를 안 덮는다 — 어느 갈래도 아닌 행이 있다');
69|   assert.equal(s.bWithNote.length + s.bNoNote.length, s.b.length);
70|   assert.equal(s.split2Big.length + s.split2Small.length, s.split2.length);
71| });
72| 

═══ tools/measure/0226-guard.test.mjs:70  ⛔안 물린 통: split2Big · split2Small ═══
62| test('A1 — ★인구조사가 **비어 있지 않고** 통이 전체를 덮는다(항등)', () => {
63|   const { rows, files } = census();
64|   assert.ok(files > 10, `잠금 파일 ${files} — 스캔이 비었으면 아래가 공허하다`);
65|   assert.ok(rows.length > 0, '절대수 단언이 0 — 정규식이 죽었다');
66|   const s = split(rows);
67|   const sum = s.invariant.length + s.synthetic.length + s.a.length + s.b.length + s.split1.length + s.split2.length;
68|   assert.equal(sum, rows.length, '★통이 전체를 안 덮는다 — 어느 갈래도 아닌 행이 있다');
69|   assert.equal(s.bWithNote.length + s.bNoNote.length, s.b.length);
70|   assert.equal(s.split2Big.length + s.split2Small.length, s.split2.length);
71| });
72| 

═══ tools/measure/0226-pack.test.mjs:59  ⛔안 물린 통: report ═══
52| test('P2 — ★항등 ②③: 값 = 리포트 + core + display · 빈 = 걸음 + ⓑ', () => {
53|   const { r, step, report, tarot } = built();
54|   const core = Object.keys(tarot).filter(isCore);
55|   const display = Object.keys(tarot).filter(isDisplay);
56|   const b = Object.keys(tarot).filter((k) => !isCore(k) && !isDisplay(k));
57|   assert.equal(core.length, CORE, '`core` 자리 수가 22 × 정·역 이 아니다');
58|   assert.equal(display.length, MAJOR_IDS.length * 2, '`display` 자리 수가 22 × 2 가 아니다');
59|   assert.equal(Object.keys(report).length + core.length + display.length, r.filled, '★항등 ② 가 안 닫힌다');
60|   assert.equal(Object.keys(step).length + b.length, r.keys - r.filled, '★항등 ③ 이 안 닫힌다');
61|   // core·display 는 **전부** 차 있고 ⓑ 는 **전부** 비어 있다(이것이 ②③ 의 뜻이다).
62|   assert.deepEqual(core.filter((k) => tarot[k] === ''), [], '`core` 에 빈 자리가 있다');
63|   assert.deepEqual(display.filter((k) => tarot[k] === ''), [], '`display` 에 빈 자리가 있다');
64|   assert.deepEqual(b.filter((k) => tarot[k] !== ''), [], 'ⓑ 에 값이 든 자리가 있다 — 코드가 문장을 만들었다는 뜻이다');
65|   assert.deepEqual(Object.keys(step).filter((k) => step[k] !== ''), [], '걸음에 값이 든 자리가 있다');
66| });
67| 

═══ tools/measure/0226-pack.test.mjs:93  ⛔안 물린 통: liveMeaningKeys ═══
78| test('P4 — ★뺀 것이 **정확히 죽은 키**다(더한 것 0 · 값 바뀐 것 0)', () => {
79|   const before = JSON.parse(build0222().files.find((f) => f.path === 'tarot.json').body);
80|   const { tarot: after } = built();
81|   const removed = Object.keys(before).filter((k) => !(k in after));
82|   const added = Object.keys(after).filter((k) => !(k in before));
83|   const changed = Object.keys(after).filter((k) => k in before && before[k] !== after[k]);
84|   assert.deepEqual(added, [], '★키를 더했다 — 이 회차는 **빼기만** 한다');
85|   assert.deepEqual(changed, [], '★값을 바꿨다 — 이 회차는 **빼기만** 한다');
86|   assert.deepEqual(new Set(removed), new Set(deadMeaningKeys()), '★뺀 집합이 죽은 키 집합과 다르다');
87|   // 뺀 것의 성질 — core·display·값이 든 자리는 **하나도** 안 빠진다.
88|   assert.deepEqual(removed.filter(isCore), [], '`core` 를 뺐다 — `core` 는 안 죽는다(08장 §5)');
89|   assert.deepEqual(removed.filter(isDisplay), [], '`display` 를 뺐다');
90|   assert.deepEqual(removed.filter((k) => before[k] !== ''), [], '★값이 든 자리를 뺐다 — 문장을 잃었다');
91|   // 모양 176 = 자리 + 죽음 (항등이 닫힌다)
92|   const shape = MAJOR_IDS.length * ORIENTATIONS.length * MEANING_AXES.length;
93|   assert.equal(liveMeaningKeys().length + removed.length, shape, '★모양 = 자리 + 죽음 이 안 닫힌다');
94| });
95| 

═══ tools/measure/0238-seat.test.mjs:39  ⛔안 물린 통: today · layer ═══
34| test('T2 ★번호 집합이 **재료표의 오늘 면 + 층**과 같다(⛔수로 말고 집합)', () => {
35|   const s = setCheck(ORDER.byN);
36|   assert.deepEqual(s.onlyOrder, [], '발주에만 있는 번호');
37|   assert.deepEqual(s.onlyTable, [], '재료표에만 있는 번호');
38|   const r = thisRound();
39|   assert.equal(r.today.length + r.layer.length, r.mine.length);
40|   assert.equal(r.mine.length + r.rest.length, 230, '★두 몫의 합이 230 이 아니다');
41| });
42| 

═══ tools/measure/0238-seat.test.mjs:109  ⛔안 물린 통: known · fresh ═══
107| test('T9 ★후보를 **두 통으로** 가른다 — 사람은 새 꼴만 읽는다', () => {
108|   const v = voiceReport();
109|   assert.equal(v.known.length + v.fresh.length, v.cand.length, '두 통의 합이 후보와 다르다');
110|   assert.ok(REGISTERED_SHAPES.length > 0, '등재된 꼴이 0 — 갈라 찍을 이유가 없다');
111|   for (const x of REGISTERED_SHAPES) assert.ok(x.why && x.shape.startsWith('…'), '등재에 사유·꼴이 없다');
112| });
113| 

═══ tools/measure/0240-seat.test.mjs:139  ⛔안 물린 통: known ═══
137| test('U9 ★후보 두 통 — 새 꼴은 **전부 배지**이고, 그 사실을 적는다', () => {
138|   const v = voiceReport();
139|   assert.equal(v.known.length + v.fresh.length, v.cand.length, '두 통의 합이 후보와 다르다');
140|   assert.ok(v.fresh.length > 0, '★새 꼴 0 — 그러면 이 갈래가 공허하다(배지 다섯이 후보여야 한다)');
141|   assert.deepEqual([...new Set(v.fresh.map((r) => r.kind))], [BADGE],
142|     '★새 꼴에 배지가 아닌 것이 섞였다 — 읽어야 한다');
143|   assert.equal(v.fresh.length, v.byKind[BADGE].length, '배지 다섯이 전부 후보가 아니다');
144| });
145| 

═══ tools/measure/0242-wiring.test.mjs:62  ⛔안 물린 통: free ═══
59| test('W4 ★★2-c 다투는 자리 — **슬롯 단위**로만 셌고 그 사실을 적었다', () => {
60|   const c = contention();
61|   assert.ok(c.keys > 0 && c.keys < DECLARED_STEP, `다투는 키가 ${c.keys} — 0 이거나 전부면 잣대가 공허하다`);
62|   assert.equal(c.keys + c.free, DECLARED_STEP, `★다투는 것 + 안 다투는 것이 걸음 선언 ${DECLARED_STEP} 이 아니다`);
63|   assert.ok(c.oldCells > 1000, `옛 셀이 ${c.oldCells} 뿐이다 — 이 수가 배선의 크기다`);
64|   /* ★★**걸음 표에 행이 없는 슬롯을 0 으로 뭉개지 않는다.** `{cardName}` 이 그 실물이고,
65|    *   그 슬롯을 가리킨 옛 셀은 **`tarot.*` 키와 다툰다**(다른 통) — ⛔빼 버리면 그 셀들이 사라진다. */
66|   /* ★★**`0246` 조건 1-a 가 하나를 더했다** — `d-report` 가 B(`{r_*}`)로 올라가자 `{r_*}` 도 걸음 표에 행이 없다.
67|    *   ⛔**결함이 아니라 셋째 통이다** — `{r_*}` 를 가리킨 옛 셀 795 는 걸음도 타로도 아니라 **`report.*` 36 과 다툰다**(09장 §2-d).
68|    *   ⇒ 목록을 넓힌 것이 아니라 **통을 이름으로 적은 것**이다. 여기에 또 늘면 **읽고 등재해라**. */
69|   assert.deepEqual(c.noStepRow, ['{cardName}', '{r_*}'],
70|     `★걸음 표에 행이 없는 슬롯이 바뀌었다 — ${c.noStepRow.join(' · ')}(읽고 등재해라)`);
71|   assert.equal(c.tarotKeys, 150, '타로 키가 150 이 아니다');
72|   assert.equal(packKeys().filter((k) => k.startsWith('report.')).length, 36, '★`{r_*}` 가 다투는 리포트 통이 36 이 아니다');
73|   /* ★**칸 단위는 못 센다** — 그 사실이 등재에 있어야 한다(안 적으면 0 으로 읽힌다). */
74|   const cell = UNMEASURED.find((u) => u.id.includes('칸 단위'));
75|   assert.ok(cell, '★「칸 단위로 못 센다」가 등재에 없다');
76|   assert.ok(cell.next.length > 20, '★언제 세는지가 없다 — 그러면 영원히 안 센다');
77| });
78| 

═══ tools/measure/0244-denominator.test.mjs:34  ⛔안 물린 통: single ═══
32| test('C2 ★1-b 셋의 합이 훑은 셀과 같다 — 그리고 **겹침을 실제로 센다**', () => {
33|   const ov = overlap();
34|   assert.equal(ov.single + ov.multi + ov.none, ov.cells, '★셋의 합이 훑은 셀과 다르다');
35|   assert.equal(ov.none, 0, '★어느 규칙에도 안 걸린 셀이 생겼다');
36|   /* ★★**겹침은 `0198` 이 원리적으로 못 보는 축**이다(그 자는 `find`). 0 이면 이 축이 공허하다. */
37|   assert.ok(ov.multi > 0, '★겹친 셀이 0 — `filter` 로 다시 대는 뜻이 없다(잣대가 공허하다)');
38|   assert.ok(ov.multiList.length > 0 && ov.multiList[0].rules.length > 1, '겹침 목록이 비었다');
39| });
40| 

═══ tools/measure/0246-tarot-identity.test.mjs:37  ⛔안 물린 통: aCoreKeys · CONFIRMED_C ═══
30| test('I2 ★★항등 `팩 = 선언 + 표시 + ⓐ` 가 닫힌다 · 세 길이 전부 닫혀 있다', () => {
31|   const id = identity();
32|   assert.equal(id.closes, true, `★항등이 안 닫힌다 — 팩 ${id.pack} 인데 합 ${id.sum}`);
33|   assert.deepEqual(id.pathsOpen, [], '★열린 길이 있다');
34|   assert.deepEqual(id.declaredOnly, [], '★팩에 없는 선언 키가 있다');
35|   assert.equal(id.declaredInPack, id.declared);
36|   assert.ok(id.display > 0 && id.aCore > 0, '★표시나 ⓐ 가 0 — 항등의 두 항이 공허하다');
37|   assert.equal(aCoreKeys().length + CONFIRMED_C.length, MAJORS.length * 2, '★ⓐ + ⓒ 가 core 전체가 아니다');
38| });
39| 

═══ tools/measure/0250-first-bucket-bands.test.mjs:36  ⛔안 물린 통: bHour ═══
33| test('F3 ★07장 §4 — B 에 시주가 없어도 `bToA` 는 **대부분 선다**', () => {
34|   assert.ok(M.btoa.bNoHour > 0, '★B 시주 없음 판이 0 — 이 물음이 공허하다');
35|   assert.ok(M.btoa.bNoHourBand > M.btoa.bNoHourNull, '★B 시주 없음에서 `bToA` 가 대부분 null 이다 — 07장 §4 의 그 줄이 엔진과 맞는다(다시 읽어라)');
36|   assert.equal(M.btoa.bNoHour + M.btoa.bHour, M.pairs);
37| });
38| 

═══ tools/measure/0252-natal-attract.test.mjs:20  ⛔안 물린 통: present · nullish ═══
15| test('T1 ★모르는 모양이면 던진다 · null 은 센다 · 항등이 깨지면 던진다', () => {
16|   assert.equal(checkShape(null), false);
17|   assert.throws(() => checkShape({ band: 'good' }), /모르는 모양/);
18|   assert.throws(() => checkShape({ count: 3, total: 8, detail: { yong: 1, heeCount: 1, giCount: 0 } }), /yong \+ heeCount/);
19|   assert.equal(checkShape({ count: 2, total: 8, detail: { yong: 1, heeCount: 1, giCount: 0 } }), true);
20|   assert.equal(M.present + M.nullish, M.pairs);
21| });
22| 

═══ tools/measure/0253-comp-binding.test.mjs:74  ⛔안 물린 통: stepPresent · stepMissing ═══
71| test('CB4 ★09장 슬롯만 센다 — 걸음 슬롯 44 · 리포트 슬롯 12(분모는 장에서)', () => {
72|   assert.equal(M.stepSlots, 44);
73|   assert.equal(M.reportSlots, 12);
74|   assert.equal(M.stepPresent.length + M.stepMissing.length, M.stepSlots);
75| });
76| 

═══ tools/measure/0255-budget-units.test.mjs:26  ⛔안 물린 통: stepSeat · reportSeat · seatTarot ═══
20| test('B2 ★단위 셋은 **서로 다른 수**다(뭉치면 이 축이 공허하다) · ⓐ 는 둘로 쪼개진다', () => {
21|   const ns = [M.u.seatTarot, M.u.shape, M.u.seatMinusA];
22|   assert.equal(new Set(ns).size, 3, `★단위 셋이 같은 수다 — ${ns.join(' / ')}`);
23|   assert.equal(M.u.aTotal, M.u.aCore + M.u.aDisplayName);
24|   assert.equal(M.u.packBudget, M.u.packKeys - M.u.aTotal);
25|   /* ★항등 — 팩 키 = 걸음 + 리포트 + 타로(자리). 안 닫히면 위 수들이 다른 것을 센 것이다. */
26|   assert.equal(M.u.stepSeat + M.u.reportSeat + M.u.seatTarot, M.u.packKeys);
27| });
28| 

═══ tools/mitigation-audit.test.mjs:32  ⛔안 물린 통: expiryCandidates · unmeasurable ═══
29| test('M2 ★일하는 규칙과 만료 후보가 갈린다 — 합 항등', { skip: MISSING }, () => {
30|   const a = mitigationAudit();
31|   // ★2026-08-18(0038 조건 4) — 버킷이 넷이 됐다: 일한다 · 만료 후보 · **처분됨** · 미측정.
32|   assert.equal(a.differs.length + a.expiryCandidates.length + a.retired.length + a.unmeasurable.length,
33|     a.results.length, '처분됨을 따로 세지 않으면 만료 후보와 뭉친다');
34|   // 하나도 안 갈리면 이 도구는 아무것도 안 본 것이다.
35|   assert.ok(a.differs.length >= 1, '벗겨도 전부 그대로면 계측기가 죽은 것이다');
36| });
37| 

═══ tools/release-gate.test.mjs:46  ⛔안 물린 통: reachable ═══
35| test('R2 사용자 도달 — **토큰분은 전부 닿는다** · 못 닿는 하나는 「구현이 없어서」다', { skip: MISSING }, () => {
36|   const a = releaseAudit();
37|   // 토큰분(legal 화면)은 전부 진입점이 있다 — `13f` 와 정반대다.
38|   for (const b of a.blockers.filter((x) => x.source === '토큰')) {
39|     assert.ok(b.route, `${b.key}: 라우트가 없다`);
40|     assert.ok(b.entries.length, `${b.key}: 진입점이 없다`);
41|   }
42|   // ★2026-08-19 — `광고` 는 **구현이 아예 없어서** 못 닿는다. 「빈칸이 두 겹」과 **다른 이유**다:
43|   //   legal 은 화면이 있는데 값이 없고, 광고는 **화면 자체가 없다.** 그래서 0 을 강제하지 않는다.
44|   assert.equal(a.unreachable, 1, `못 닿는 것: ${a.blockers.filter((b) => !b.route).map((b) => b.key)}`);
45|   assert.deepEqual(a.blockers.filter((b) => !b.route).map((b) => b.key), ['광고']);
46|   assert.equal(a.reachable + a.unreachable, a.total, '합 항등');
47|   assert.deepEqual(Object.keys(DOC_ROUTES).sort(), ['privacy', 'terms']);
48| });
49| 

═══ tools/release-gate.test.mjs:177  ⛔안 물린 통: notBlocking ═══
173| test('O1 ★갈래는 항목을 **안 잃는다** — 지우는 게 아니라 칸을 옮긴다', () => {
174|   const o = open1Audit();
175|   assert.equal(o.total, scanBlockers().length,
176|     '갈래를 세웠더니 항목 수가 달라졌다 — 「지우지 말고 갈라라」 위반');
177|   assert.equal(o.blocking + o.notBlocking, o.total, '어느 칸에도 안 선 항목이 있다');
178|   for (const r of o.rows) assert.ok(r.bucket in OPEN1_BUCKETS, `${r.key}: 모르는 칸 ${r.bucket}`);
179| });
180| 

═══ tools/request-probe.test.mjs:232  ⛔안 물린 통: undecided ═══
229| test('A4 판별 기준 재료 — 수를 세고, 못 가르는 것은 `unknown` 으로 남긴다(조건 7)', () => {
230|   const c = kindRuleCoverage();
231|   assert.equal(c.total, REQUESTS.length, 'kind 규칙 커버리지는 **전건**을 본다 — 발신 전도 분류 근거를 갖는다');
232|   assert.equal(c.discriminated + c.undecided.length, c.total, '합 항등');
233|   /* ★★**상태가 둘에서 셋이 됐다**(2026-08-21 · `RC12`). 1판 단언은 「기준이 못 가르는 것 = 우리가 안 채운 것」이었고
234|    *   그때는 맞았다. `RC12` 에서 셋째가 나왔다 — **`kind` 는 아는데 근거가 우리 손 밖에 있다**
235|    *   (원 발신문은 감독이 준비하고 Kenny 가 보냈다 · 우리에겐 회신만 있다).
236|    *   ⇒ **단언을 느슨하게 하지 않고 분류를 하나 늘린다**(`X7` 선례). 두 축을 따로 잠근다. */
237|   assert.deepEqual(c.trulyUndecided.sort(), REQUESTS.filter((r) => r.kind === 'unknown').map((r) => r.id).sort(),
238|     '진짜 미결 = 기준도 못 가르고 밖에 근거가 있다고도 안 적은 것');
239|   assert.deepEqual(c.outside.sort(), ['RC12-1', 'RC12-2', 'RC12-3'],
240|     '밖에 근거가 있는 것은 **사유를 적은 것만** 센다 — 안 적으면 진짜 미결로 떨어진다');
241|   for (const id of c.outside) {
242|     const r = REQUESTS.find((x) => x.id === id);
243|     assert.notEqual(r.kind, 'unknown', `${id}: 밖에 근거가 있다면서 kind 가 unknown 이면 앞뒤가 안 맞는다`);
244|     assert.match(r.kindOutside, /지어내지 않는다|손 밖에/, `${id}: 왜 인용을 못 하는지가 사유에 있어야 한다`);
245|   }
246|   // ★합 항등은 셋으로 갈려도 유지된다 — 어느 하나가 조용히 빠지지 않는다.
247|   assert.equal(c.discriminated + c.trulyUndecided.length + c.outside.length, c.total, '3분할 합 항등');
248|   // 재료는 양쪽 원문을 다 들고 있다 — 판정은 하지 않는다.
249|   assert.ok(RC2B_EVIDENCE.요청측.quote.includes('요청 반영'));
250|   assert.ok(RC2B_EVIDENCE.통보측.quote.includes('Kenny 결정'));
251|   assert.equal(RC2B_EVIDENCE.질문문.found, false);
252|   assert.match(RC2B_EVIDENCE.판정, /하지 않는다/);
253| });
254| 
255| /* ══ 앵커 구간 · 등록 위생 (2026-08-18 신설 · 지시 0034 조건 1·2) ═══════════════
256|  * ★원래 결함 — `0032` 가 준 `anchor:'id="13f"' + needle:'6c'` 를 읽으면 **「13f 안의 6c」**로 읽힌다.
257|  *   그런데 코드는 앵커를 **존재 확인**으로만 쓰고 니들을 **전역**으로 셌다. 전역 `6c` = 5회 · `카드` = 79회.
258|  */
259| 

═══ tools/request-probe.test.mjs:348  ⛔안 물린 통: checked ═══
330| test('N5 등록 위생 4종이 실제로 잡는다(뮤테이션) · 소급은 안 한다', { skip: MISSING }, () => {
331|   const src = readFileSync(P, 'utf8');
332|   const mk = (o) => ({ id: 'T', what: '', expect: 'present', asOf: '2026-08-18', sent: '2026-08-18', kind: '요청', kindWhy: 'x', ...o });
333|   const hits = (r) => needleHygiene([r], src).problems;
334|   // ① absent + 앵커 없음
335|   assert.match(hits(mk({ needle: '있을리없는문자열', expect: 'absent' }))[0], /앵커가 없다/);
336|   // ② 3자 미만인데 앵커도 exclude 도 없음
337|   assert.ok(hits(mk({ needle: '없' })).some((x) => /2자|1자/.test(x)));
338|   // ③ present 인데 구간에 이미 있다 = 도착을 못 보는 초록
339|   assert.ok(hits(mk({ needle: '오늘', anchor: 'id="13c"' })).some((x) => /이미 \d+회 있다/.test(x)));
340|   // 정상 등록은 통과
341|   // ★2026-08-20 — `배정 취소` 는 **도착해서 이미 있다**(그래서 ③ 이 걸린다). 정상 등록의 예를
342|   //   **아직 안 온 문구**로 바꾼다 — 이 자리가 재는 것은 「도착 전 등록이 깨끗한가」다.
343|   assert.deepEqual(hits(mk({ needle: '아직 안 온 문구 zz9', anchor: 'id="3c"' })), []);
344|   // ⓓ 소급 안 함 — 옛 등록은 검사 대상이 아니고, **그 수를 찍는다**
345|   const all = needleHygiene(REQUESTS, src);
346|   assert.equal(all.problems.length, 0);
347|   assert.ok(all.grandfathered > 0, '소급 제외 수가 0 이면 소급을 안 한 게 아니다');
348|   assert.equal(all.checked + all.grandfathered, REQUESTS.length, '합 항등');
349| });
350| 
351| /* ══ 만료 처분 · 재도입 조건 (2026-08-18 · 지시 0038 조건 4) ═══════════════════
352|  * ★만료의 단위는 「규칙」이 아니라 **「규칙 × 적용 대상」**이다. 규칙은 안 지우고 **적용을 뺐다.** */
353| 