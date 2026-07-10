export function curiousResultStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">그 사람, 궁금해</span><span style="width:18px;"></span></div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <!-- 헤더: 상대가 주인공 -->
          <div style="display:flex;align-items:center;gap:14px;">
            <div style="width:56px;height:56px;border-radius:50%;background:var(--token-good-bg);color:var(--element-wood);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;">서</div>
            <div><div style="font-size:22px;font-weight:600;">서연</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:2px;">오늘의 케미 · <span style="color:var(--element-wood);font-weight:600;">좋아요 78</span></div></div>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);">이 조회는 나만 봐요. 상대에겐 아무 알림도 가지 않아요</div>
          <!-- 카드 3장 -->
          <div style="background:var(--color-surface-alt);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">서연, 오늘은요</div>
            <div style="font-size:15px;line-height:1.6;">오늘은 마음이 활짝 열려 있는 하루예요. 가벼운 농담에도 크게 웃어줄 결이에요.</div>
          </div>
          <div style="background:var(--color-surface-alt);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">다가가기 좋은 타이밍</div>
            <div style="font-size:15px;line-height:1.6;">늦은 오후, 하루의 긴장이 풀릴 즈음에 말 걸면 자연스러워요.</div>
          </div>
          <div style="background:var(--situation-bored);border-radius:18px;padding:18px;display:flex;align-items:center;gap:12px;">
            <div style="flex:1;"><div style="font-size:12px;color:var(--illus-number-label);font-weight:600;margin-bottom:6px;">오늘의 한 마디</div><div style="font-size:15px;line-height:1.5;font-weight:500;">"이거 보고 딱 네 생각났어"</div></div>
            <button style="background:var(--color-surface);color:var(--illus-number-label);font-size:13px;font-weight:600;padding:9px 15px;border-radius:999px;cursor:pointer;">복사</button>
          </div>
          <button style="width:100%;background:var(--color-surface);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">궁합으로 이어보기</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">이 사람을 저장해두면 매일 흐름을 볼 수 있어요</div>
        </div>
      </div>`;
}
