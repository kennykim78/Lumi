// SOURCE: 컴프 아트보드 **6c**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function roomSoloStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-date),rgba(248,227,234,0));padding:30px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">오늘 소개팅 궁합</span><span style="width:18px;"></span></div>
        </div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <div style="font-size:18px;font-weight:600;letter-spacing:-0.02em;">먼저 내 케미부터 볼게요</div>
          <!-- 반쪽 소환 teaser -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;align-items:center;gap:16px;">
            <span style="position:relative;width:56px;height:56px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="flex:1;"><div style="font-size:13px;color:var(--color-text-muted);margin-bottom:4px;">오늘 나의 케미 유형</div><div style="font-size:17px;font-weight:600;line-height:1.4;">너와 최고 케미는<br><span style="color:var(--token-caution-fg);">뱀띠 · 화(火)의 기운</span></div></div>
          </div>
          <div style="font-size:13.5px;color:var(--color-text-muted);line-height:1.6;text-align:center;">정확한 결과는 상대가 생년월일을 넣으면 열려요</div>
          <!-- 상대 초대 QR/코드 -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:22px;padding:22px;display:flex;flex-direction:column;align-items:center;gap:12px;">
            <div style="font-size:13px;color:var(--color-text-muted);">참여 코드</div>
            <div style="font-family:ui-monospace,Menlo,monospace;font-size:34px;font-weight:500;letter-spacing:0.14em;line-height:1;">371508</div>
            <div style="background:var(--color-surface);border:1px solid var(--room-qr-box-border);border-radius:14px;padding:9px;">
              <svg width="96" height="96" viewBox="0 0 116 116" style="display:block;"><g fill="var(--color-text)"><path d="M8 8h30v30h-30z"/><rect x="14" y="14" width="18" height="18" fill="#fff"/><rect x="19" y="19" width="8" height="8"/><path d="M78 8h30v30h-30z"/><rect x="84" y="14" width="18" height="18" fill="#fff"/><rect x="89" y="19" width="8" height="8"/><path d="M8 78h30v30h-30z"/><rect x="14" y="84" width="18" height="18" fill="#fff"/><rect x="19" y="89" width="8" height="8"/><rect x="50" y="10" width="6" height="6"/><rect x="60" y="10" width="6" height="6"/><rect x="50" y="20" width="6" height="6"/><rect x="66" y="24" width="6" height="6"/><rect x="10" y="50" width="6" height="6"/><rect x="20" y="50" width="6" height="6"/><rect x="10" y="62" width="6" height="6"/><rect x="24" y="66" width="6" height="6"/><rect x="50" y="50" width="6" height="6"/><rect x="62" y="50" width="6" height="6"/><rect x="72" y="56" width="6" height="6"/><rect x="88" y="52" width="6" height="6"/><rect x="98" y="60" width="6" height="6"/><rect x="52" y="62" width="6" height="6"/><rect x="60" y="72" width="6" height="6"/><rect x="74" y="72" width="6" height="6"/><rect x="86" y="78" width="6" height="6"/><rect x="98" y="88" width="6" height="6"/><rect x="52" y="86" width="6" height="6"/><rect x="66" y="90" width="6" height="6"/><rect x="78" y="96" width="6" height="6"/><rect x="90" y="98" width="6" height="6"/><rect x="60" y="100" width="6" height="6"/></g></svg>
            </div>
            <button style="width:100%;background:var(--color-primary);border:none;color:#fff;font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;margin-top:2px;">초대 링크 공유</button>
            <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">이 링크·코드를 상대에게 보내면 함께 완성돼요</div>
          </div>
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;color:var(--color-text-faint);"><span style="display:flex;gap:3px;"><span style="width:5px;height:5px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite;"></span><span style="width:5px;height:5px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite .2s;"></span><span style="width:5px;height:5px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite .4s;"></span></span>상대가 들어오길 기다리는 중…</div>
        </div>
      </div>`;
}
