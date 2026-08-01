// SOURCE: 컴프 아트보드 **6e**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function joinPairStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);position:relative;">
        <span style="position:absolute;left:78px;top:150px;width:6px;height:6px;background:var(--mascot-heart-antenna);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
        <span style="position:absolute;right:84px;top:210px;width:5px;height:5px;background:var(--element-earth);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:56px 32px;text-align:center;">
          <div style="display:flex;justify-content:center;margin-bottom:2px;"><span style="display:inline-flex;align-items:center;gap:7px;background:var(--color-surface);border-radius:999px;padding:6px 13px;font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--illus-rose-label);"><span style="width:11px;height:6px;border:1.6px solid var(--mascot-heart-antenna);border-radius:99px;transform:rotate(-40deg);display:inline-block;"></span>yeona.app/join</span></div>
          <!-- 페어 마스코트 만남 -->
          <span style="position:relative;width:150px;height:88px;display:inline-block;">
            <span style="position:absolute;left:8px;top:14px;width:64px;height:64px;display:inline-block;"><svg viewBox="0 0 54 54" width="64" height="64"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <span style="position:absolute;right:8px;top:10px;width:60px;height:60px;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--element-earth)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <span style="position:absolute;left:69px;top:38px;color:var(--mascot-heart-antenna);font-size:18px;">♥</span>
          </span>
          <div>
            <h1 style="font-size:25px;font-weight:600;margin:0 0 12px;letter-spacing:-0.02em;">케미를 완성했어요!</h1>
            <div style="font-size:15px;color:var(--color-text-muted);line-height:1.6;">지현님과의 케미를 함께 완성했어요</div>
          </div>
          <div style="font-size:13px;color:var(--color-text-faint);line-height:1.5;margin-top:4px;">결과는 상대의 화면에서 열려요</div>
        </div>
      </div>`;
}
