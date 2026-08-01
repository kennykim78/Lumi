// SOURCE: 컴프 아트보드 **7d**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function connectionBannerStaticHtml() {
  return `<div style="background:var(--color-bg);border-radius:28px;padding:24px;display:flex;flex-direction:column;gap:16px;">
        <div style="background:var(--token-caution-bg);border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:flex-start;gap:11px;">
            <span style="width:20px;height:20px;border-radius:50%;background:var(--token-caution-fg);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;margin-top:1px;">!</span>
            <span style="font-size:14px;line-height:1.5;color:var(--color-text-muted);flex:1;">연결이 불안정해요. 다시 연결을 시도하는 중이에요</span>
          </div>
          <button style="align-self:flex-start;background:var(--color-surface);color:var(--color-text-muted);font-size:13px;font-weight:600;padding:9px 18px;border-radius:999px;cursor:pointer;">다시 시도</button>
        </div>
        <div style="font-size:12px;color:var(--color-text-faint);line-height:1.5;">color만으로 의미를 전달하지 않도록 아이콘·문구를 항상 함께 노출해요. 복구되면 자동으로 사라져요.</div>
      </div>`;
}
