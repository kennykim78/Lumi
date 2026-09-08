// SOURCE: 컴프 아트보드 **6f**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// R3 step1 — CURIOUS RESULT(컴프 6f "그 사람의 오늘") **정적 이식본** = 픽셀 진실.
// 출처: _comp-import/segments/6f-curious-live-2026-07-20.html (라이브 596~634줄)
// 변환: 인라인 hex → 토큰 변수 / 아트보드 프레임(width·border·radius·overflow) 드롭 / 목업 텍스트 유지.
//
// ★ 재정의(v7 CW-A E-2 · lumi-ux-realign-v1 §B): 주어가 "나×상대" → "그 사람(솔로)".
//   구본 대비 삭제: 관계 점수 배지(오늘의 케미 78) · "오늘의 한 마디" + 복사 버튼 · "궁합으로 이어보기".
//   구본 대비 신설: "컨디션 흐름" 카드 · 푸터 "나와의 케미 보기" CTA(세이지 fill).
export function curiousResultStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">그 사람의 오늘</span><span style="width:18px;"></span></div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <!-- 헤더: 상대가 주인공 (2인칭 관찰 · 관계 점수 없음) -->
          <div style="display:flex;align-items:center;gap:14px;">
            <div style="width:56px;height:56px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;">민</div>
            <div><div style="font-size:22px;font-weight:600;">민수님의 오늘</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:2px;">그 사람의 하루를 살짝 들여다봐요</div></div>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);">이 조회는 나만 봐요. 상대에겐 아무 알림도 가지 않아요</div>
          <!-- 카드 3장 고정 · 시각화 없음 (1d 도넛과 다른 가벼운 밀도) -->
          <!-- 블록 1 · 오늘 온도 -->
          <div style="background:var(--color-surface-sunken);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">오늘 이 사람</div>
            <div style="font-size:15px;line-height:1.6;">지금 민수님은 <b style="font-weight:600;">잔잔하게 흐르는 하루</b>예요. 큰 기복 없이 차분하게 채워가는 결이에요.</div>
          </div>
          <!-- 블록 2 · 오늘 컨디션 -->
          <div style="background:var(--color-surface-sunken);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">오늘 컨디션</div>
            <div style="font-size:15px;line-height:1.6;">오후로 갈수록 <b style="font-weight:600;">여유가 생기는 흐름</b>이에요. 아침보다 늦은 시간이 편안해요.</div>
          </div>
          <!-- 블록 3 · 다가가기 좋은 타이밍 -->
          <div style="background:var(--curious-accent-bg);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--curious-accent-fg);font-weight:600;margin-bottom:8px;">다가가기 좋은 타이밍</div>
            <div style="font-size:15px;line-height:1.6;">오늘은 <b style="font-weight:600;">짧은 안부</b>가 좋아요. 무겁지 않게, 툭 건네는 한마디면 충분해요.</div>
          </div>
          <!-- 푸터: 관계 화면으로 이어지는 CTA 1개 (관계 내용은 이 화면에 없음) -->
          <a href="#3a" style="width:100%;box-sizing:border-box;background:var(--token-good-fg);border:none;color:var(--color-bg);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;text-align:center;text-decoration:none;display:block;">나와의 케미 보기</a>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">관계 이야기는 나와의 케미에서 이어져요 · 연인 → 소개팅(<a href="#3c" style="color:#B5738A;">3c</a>) · 그 외 → 친목(<a href="#3a" style="color:var(--token-good-fg);">3a</a>)</div>
        </div>
      </div>`;
}
