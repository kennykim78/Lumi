// SOURCE: 컴프 아트보드 **6d**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function roomUnlockStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-date),rgba(248,227,234,0));padding:30px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">오늘 소개팅 궁합</span><span style="font-size:13px;color:var(--color-primary);font-weight:600;">공유</span></div>
        </div>
        <div style="padding:8px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <!-- heading(h2) · 해금 배지 — 이 화면의 제목 역할 · 폴링 해금 시 포커스 착지점 (WCAG 2.4.6 / 2.4.3) · 시각 스펙 불변 -->
          <div data-heading-level="h2" style="display:inline-flex;align-self:center;align-items:center;gap:8px;background:var(--token-good-bg);color:var(--element-wood);font-size:13px;font-weight:600;padding:8px 16px;border-radius:999px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--element-wood);display:inline-flex;align-items:center;justify-content:center;"><span style="width:6px;height:3px;border-left:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(-45deg);margin-top:-1px;"></span></span>둘의 케미가 완성됐어요!</div>
          <!-- 페어 마스코트 + 점수 -->
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
            <span style="position:relative;width:132px;height:74px;display:inline-block;">
              <span style="position:absolute;left:6px;top:12px;width:56px;height:56px;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--element-earth)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
              <span style="position:absolute;right:6px;top:8px;width:60px;height:60px;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
              <span style="position:absolute;left:60px;top:34px;color:var(--mascot-heart-antenna);font-size:16px;">♥</span>
            </span>
            <div style="font-size:13px;color:var(--color-text-muted);">나 <span style="color:var(--mascot-heart-antenna);">♥</span> 지현</div>
            <div style="display:flex;align-items:baseline;gap:10px;"><span style="width:10px;height:10px;border-radius:50%;background:var(--element-wood);"></span><span style="font-size:52px;font-weight:300;line-height:1;">86</span><span style="font-size:15px;color:var(--color-text-muted);">설레는 케미</span></div>
          </div>
          <p style="margin:0;font-size:15px;line-height:1.6;text-align:center;color:var(--color-text);">오늘은 먼저 말 걸기 좋은 날 — 취향이 겹치는 대화로 시작해봐요</p>
          <!-- 잘 맞는 5가지 -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:6px;">잘 맞는 5가지</div>
            <div style="font-size:12.5px;color:var(--color-text-faint);line-height:1.55;margin-bottom:14px;">대화·취향·에너지·가치관·거리감 다섯 갈래로 봤어요</div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">대화</span><span style="flex:1;height:7px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:90%;background:var(--element-wood);border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">취향</span><span style="flex:1;height:7px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:82%;background:var(--element-wood);border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">에너지</span><span style="flex:1;height:7px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:74%;background:var(--element-earth);border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">가치관</span><span style="flex:1;height:7px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:68%;background:var(--element-earth);border-radius:999px;"></span></span></div>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">거리감</span><span style="flex:1;height:7px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:78%;background:var(--element-wood);border-radius:999px;"></span></span></div>
            </div>
          </div>
          <!-- 첫 문장 추천 -->
          <div style="background:var(--situation-date);border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:12px;">
            <div style="flex:1;"><div style="font-size:12px;color:var(--illus-rose-label);font-weight:600;margin-bottom:3px;">첫 문장 추천</div><div style="font-size:14.5px;font-weight:500;line-height:1.4;">주말엔 보통 뭐 하면서 쉬세요?</div></div>
            <button style="border:1px solid var(--date-firstline-btn-border);background:var(--color-surface);color:var(--illus-rose-label);font-size:13px;font-weight:600;padding:9px 15px;border-radius:999px;cursor:pointer;flex:none;">복사</button>
          </div>
        </div>
      </div>`;
}
