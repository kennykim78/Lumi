// SOURCE: 컴프 아트보드 **7b**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function peopleEmptyStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:34px 24px 0;display:flex;flex-direction:column;gap:18px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;">사람</h1><span style="width:38px;height:38px;border-radius:50%;background:var(--color-primary);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:300;">+</span></div>
          <div style="background:var(--color-surface-alt);border-radius:14px;padding:11px 16px;font-size:14px;color:var(--color-text-faint);">이름으로 검색</div>
          <div style="display:flex;gap:8px;">
            <span style="background:var(--color-primary);color:#fff;border-radius:999px;padding:8px 15px;font-size:13px;font-weight:600;">전체</span>
            <span style="background:var(--color-surface);border-radius:999px;padding:8px 15px;font-size:13px;color:var(--color-text-muted);">친구</span>
            <span style="background:var(--color-surface);border-radius:999px;padding:8px 15px;font-size:13px;color:var(--color-text-muted);">연인</span>
            <span style="background:var(--color-surface);border-radius:999px;padding:8px 15px;font-size:13px;color:var(--color-text-muted);">회사</span>
          </div>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:60px 40px;text-align:center;">
          <span style="position:relative;width:104px;height:72px;display:inline-block;">
            <span style="position:absolute;left:0;top:8px;width:56px;height:56px;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/><ellipse cx="38" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/></svg></span>
            <span style="position:absolute;right:0;top:0;width:56px;height:56px;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--element-earth)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
          </span>
          <div style="font-size:15px;color:var(--color-text-muted);line-height:1.5;">아직 저장한 사람이 없어요<br><span style="font-size:13px;color:var(--color-text-faint);">공유하고 나면 여기에 사람이 쌓여요</span></div>
          <button style="background:var(--color-primary);border:none;color:#fff;font-size:15px;font-weight:600;padding:14px 28px;border-radius:999px;cursor:pointer;">사람 추가</button>
        </div>
        <div style="display:flex;justify-content:space-around;align-items:flex-end;padding:14px 24px 24px;border-top:1px solid var(--color-border);">
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="width:20px;height:20px;border-radius:50%;border:1.6px solid var(--color-text-faint);box-shadow:inset -5px 0 0 var(--color-text-faint);"></span><span style="font-size:11px;color:var(--color-text-faint);">홈</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="position:relative;width:22px;height:16px;display:inline-block;"><span style="position:absolute;left:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid var(--color-text);"></span><span style="position:absolute;right:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid var(--color-text);background:var(--color-bg);"></span></span><span style="font-size:11px;color:var(--color-text);font-weight:600;">사람</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="display:flex;flex-direction:column;gap:3.5px;width:19px;"><span style="height:1.7px;background:var(--color-text-faint);border-radius:2px;"></span><span style="height:1.7px;background:var(--color-text-faint);border-radius:2px;width:13px;"></span><span style="height:1.7px;background:var(--color-text-faint);border-radius:2px;"></span></span><span style="font-size:11px;color:var(--color-text-faint);">설정</span></div>
        </div>
      </div>`;
}
