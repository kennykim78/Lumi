// R3 step1 정적 이식 — 컴프 8d 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **8d**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// 프레임 제거 · hex→tokens.css 토큰 · 헤더 마스코트=정식 SVG(mascot.js SHAPES.heart).
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function datingEntryStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-date),rgba(248,227,234,0));padding:30px 24px 8px;position:relative;">
          <span style="position:absolute;left:70px;top:28px;width:5px;height:5px;background:var(--mascot-heart-antenna);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">소개팅</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60" role="img" aria-hidden="true"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">설레는 오늘의 케미</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">설레는 오늘, 두 사람의 케미를 확인해요</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">내 정보</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--situation-date);color:var(--color-primary);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">예</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">예나 <span style="font-size:12px;color:var(--friend-gender-female-text);background:var(--situation-date);padding:2px 8px;border-radius:999px;font-weight:600;margin-left:2px;">여성</span></div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">1996. 09. 08</div></div>
              <span style="font-size:13px;color:var(--color-primary);font-weight:600;">수정</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">상대 생년월일 <span style="color:var(--color-text-faint);">(선택)</span></div>
            <div style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:15px 20px;display:flex;align-items:baseline;gap:6px;"><span style="font-size:26px;font-weight:300;color:var(--color-text-faint);">YYYY.MM.DD</span><span style="width:2px;height:24px;background:var(--color-primary);margin-left:auto;animation:yeonaPulse 1.1s ease-in-out infinite;"></span></div>
          </div>
          <button style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;margin-top:2px;">함께 케미 보기</button>
          <button style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">혼자 시작하기</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">먼저 내 케미부터 보고, 상대는 링크로 초대할 수 있어요</div>
        </div>
      </div>`;
}
