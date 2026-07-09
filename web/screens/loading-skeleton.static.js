export function loadingSkeletonStaticHtml() {
  return `<div style="width:430px;flex:none;background:#FBFAF7;border:1px solid #DED9D0;border-radius:28px;padding:24px;display:flex;flex-direction:column;gap:14px;">
        <div style="height:140px;background:#F3F1EC;border-radius:18px;position:relative;overflow:hidden;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,#FFFFFF,transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite;"></span></div>
        <div style="height:88px;background:#F3F1EC;border-radius:18px;position:relative;overflow:hidden;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,#FFFFFF,transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .2s;"></span></div>
        <div style="height:88px;background:#F3F1EC;border-radius:18px;position:relative;overflow:hidden;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,#FFFFFF,transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .4s;"></span></div>
        <div style="height:88px;background:#F3F1EC;border-radius:18px;position:relative;overflow:hidden;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,#FFFFFF,transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .6s;"></span></div>
        <div style="font-size:12px;color:#A6A199;text-align:center;margin-top:2px;">불러오는 중…</div>
      </div>`;
}
