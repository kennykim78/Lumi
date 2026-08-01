// SOURCE: 컴프 아트보드 **7e**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function loadingSkeletonStaticHtml() {
  return `<div style="background:var(--color-bg);border-radius:28px;padding:24px;display:flex;flex-direction:column;gap:14px;">
        <div style="height:140px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite;"></span></div>
        <div style="height:88px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .2s;"></span></div>
        <div style="height:88px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .4s;"></span></div>
        <div style="height:88px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .6s;"></span></div>
        <div style="font-size:12px;color:var(--color-text-faint);text-align:center;margin-top:2px;">불러오는 중…</div>
      </div>`;
}
