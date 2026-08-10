// R3 개정3 묶음2 step1 정적 이식 — 컴프 4e 설정 아트보드 목업 그대로(로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **4e**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function settingsStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="padding:34px 24px 0;"><h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;">설정</h1></div>
        <div style="padding:24px 24px 24px;display:flex;flex-direction:column;gap:24px;">
          <div>
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;padding:0 4px 8px;letter-spacing:0.03em;">내 정보</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;overflow:hidden;">
              <div style="padding:15px 18px;display:flex;"><span style="font-size:15px;flex:1;">생일</span><span style="font-size:15px;color:var(--color-text-muted);">1997. 03. 15</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:15px 18px;display:flex;"><span style="font-size:15px;flex:1;">부르는 이름</span><span style="font-size:15px;color:var(--color-text-muted);">민수</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:15px 18px;display:flex;"><span style="font-size:15px;flex:1;">성별</span><span style="font-size:15px;color:var(--color-text-muted);">남성</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:15px 18px;display:flex;"><span style="font-size:15px;flex:1;">태어난 시</span><span style="font-size:15px;color:var(--color-text-faint);">몰라요</span></div>
            </div>
          </div>
          <div>
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;padding:0 4px 8px;letter-spacing:0.03em;">앱</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;overflow:hidden;">
              <div style="padding:15px 18px;display:flex;"><span style="font-size:15px;flex:1;">언어</span><span style="font-size:15px;color:var(--color-text-muted);">한국어</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:13px 18px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">매운맛 카드 끄기</span><span style="width:44px;height:26px;border-radius:999px;background:var(--color-surface-alt);position:relative;flex:none;"><span style="position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,0.12);"></span></span></div>
            </div>
          </div>
          <div>
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;padding:0 4px 8px;letter-spacing:0.03em;">데이터</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;overflow:hidden;">
              <div style="padding:15px 18px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">내보내기</span><span style="color:var(--color-text-faint);font-size:17px;">›</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:15px 18px;display:flex;"><span style="font-size:15px;color:var(--token-caution-fg);">모든 데이터 삭제</span></div>
            </div>
          </div>
          <div>
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;padding:0 4px 8px;letter-spacing:0.03em;">정보</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;overflow:hidden;">
              <div style="padding:15px 18px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">이용약관</span><span style="color:var(--color-text-faint);font-size:17px;">›</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:15px 18px;display:flex;align-items:center;"><span style="font-size:15px;flex:1;">개인정보 처리방침</span><span style="color:var(--color-text-faint);font-size:17px;">›</span></div>
            </div>
          </div>
          <div style="text-align:center;font-size:12px;color:var(--color-text-faint);padding-top:4px;">yeona 1.0.0</div>
        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-around;align-items:flex-end;padding:14px 24px 24px;border-top:1px solid var(--color-border);">
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="width:20px;height:20px;border-radius:50%;border:1.6px solid var(--color-text-faint);box-shadow:inset -5px 0 0 var(--color-text-faint);"></span><span style="font-size:11px;color:var(--color-text-faint);">홈</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="position:relative;width:22px;height:16px;display:inline-block;"><span style="position:absolute;left:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid var(--color-text-faint);"></span><span style="position:absolute;right:1px;top:2px;width:11px;height:11px;border-radius:50%;border:1.6px solid var(--color-text-faint);background:var(--color-bg);"></span></span><span style="font-size:11px;color:var(--color-text-faint);">사람</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="display:flex;flex-direction:column;gap:3.5px;width:19px;"><span style="height:1.7px;background:var(--color-text);border-radius:2px;"></span><span style="height:1.7px;background:var(--color-text);border-radius:2px;width:13px;"></span><span style="height:1.7px;background:var(--color-text);border-radius:2px;"></span></span><span style="font-size:11px;color:var(--color-text);font-weight:600;">설정</span></div>
        </div>
      </div>`;
}
