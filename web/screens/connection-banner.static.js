export function connectionBannerStaticHtml() {
  return `<div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:28px;padding:24px;display:flex;flex-direction:column;gap:16px;">
        <div style="background:#F2E8F0;border:1px solid #B98BB0;border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:flex-start;gap:11px;">
            <span style="width:20px;height:20px;border-radius:50%;background:#B98BB0;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;flex:none;margin-top:1px;">!</span>
            <span style="font-size:14px;line-height:1.5;color:#7A4E73;flex:1;">연결이 불안정해요. 다시 연결을 시도하는 중이에요</span>
          </div>
          <button style="align-self:flex-start;background:#FFFFFF;border:1px solid #D9B8D3;color:#8A5A82;font-size:13px;font-weight:600;padding:9px 18px;border-radius:999px;cursor:pointer;">다시 시도</button>
        </div>
        <div style="font-size:12px;color:#A6A199;line-height:1.5;">color만으로 의미를 전달하지 않도록 아이콘·문구를 항상 함께 노출해요. 복구되면 자동으로 사라져요.</div>
      </div>`;
}
