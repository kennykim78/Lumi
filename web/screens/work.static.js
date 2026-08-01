// R3 step1 정적 이식 — 컴프 3b 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **3b**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function workStaticHtml() {
  return `      <div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-work),rgba(229,232,241,0));padding:32px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">회사</span><span style="font-size:13px;color:var(--color-primary);font-weight:600;">공유</span></div>
          <div style="display:flex;align-items:center;gap:16px;margin-top:12px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;left:31px;top:2px;width:2px;height:10px;background:var(--mascot-block-ray);"></span><span style="position:absolute;left:27px;top:0;width:9px;height:9px;border-radius:50%;background:var(--token-mid-fg);"></span><span style="position:absolute;left:10px;top:13px;width:44px;height:44px;border-radius:15px;background:var(--mascot-block-body);"></span><span style="position:absolute;left:22px;top:30px;width:6px;height:6px;border-radius:50%;background:var(--mascot-block-ink);"></span><span style="position:absolute;left:37px;top:30px;width:6px;height:6px;border-radius:50%;background:var(--mascot-block-ink);"></span><span style="position:absolute;left:26px;top:42px;width:12px;height:2.5px;border-radius:2px;background:var(--mascot-block-ink);"></span></span>
            <h1 style="font-size:21px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">오늘 회의,<br>지훈님 옆이 답이에요</h1>
          </div>
        </div>
        <div style="padding:16px 24px 28px;display:flex;flex-direction:column;gap:20px;">
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;overflow:hidden;">
            <div style="padding:14px 18px;font-size:14px;color:var(--color-text-muted);border-bottom:1px solid var(--color-border);">동료 케미 랭킹</div>
            <div style="padding:15px 18px;display:flex;align-items:center;gap:12px;"><span style="font-size:14px;color:var(--color-text-faint);width:14px;">1</span><span style="font-size:15px;font-weight:600;width:44px;">지훈</span><span style="font-size:13px;color:var(--color-text-muted);flex:1;">결론부터 말하면 통해요</span><span style="width:8px;height:8px;border-radius:50%;background:var(--token-good-fg);"></span><span style="font-size:20px;">82</span></div>
            <div style="height:1px;background:var(--color-border);"></div>
            <div style="padding:15px 18px;display:flex;align-items:center;gap:12px;"><span style="font-size:14px;color:var(--color-text-faint);width:14px;">2</span><span style="font-size:15px;font-weight:600;width:44px;">민수</span><span style="font-size:13px;color:var(--color-text-muted);flex:1;">브레인스토밍 파트너</span><span style="width:8px;height:8px;border-radius:50%;background:var(--token-good-fg);"></span><span style="font-size:20px;">74</span></div>
            <div style="height:1px;background:var(--color-border);"></div>
            <div style="padding:15px 18px;display:flex;align-items:center;gap:12px;"><span style="font-size:14px;color:var(--color-text-faint);width:14px;">3</span><span style="font-size:15px;font-weight:600;width:44px;">수진</span><span style="font-size:13px;color:var(--color-text-muted);flex:1;">오후에 얘기 꺼내기</span><span style="width:8px;height:8px;border-radius:50%;background:var(--token-mid-fg);"></span><span style="font-size:20px;">55</span></div>
          </div>
          <div style="display:flex;gap:12px;">
            <div style="flex:1;background:var(--token-good-bg);border-radius:18px;padding:16px;"><div style="font-size:12px;color:var(--token-good-fg);font-weight:600;margin-bottom:8px;">오늘 할 일</div><div style="font-size:14px;line-height:1.5;">오전에 보고<br>숫자로 말하기</div></div>
            <div style="flex:1;background:var(--token-caution-bg);border-radius:18px;padding:16px;"><div style="font-size:12px;color:var(--token-caution-fg);font-weight:600;margin-bottom:8px;">오늘 아껴둘 것</div><div style="font-size:14px;line-height:1.5;">긴 사설<br>늦은 오후 결정</div></div>
          </div>
          <div style="background:var(--color-surface-alt);border-radius:16px;padding:15px 16px;font-size:14px;color:var(--color-text-muted);line-height:1.55;"><b style="color:var(--color-text);">상사 시그널</b> — 오늘은 결론부터 말하면 통해요</div>
          <div style="background:var(--situation-work);border-radius:20px;padding:18px;display:flex;align-items:center;gap:12px;">
            <div style="flex:1;"><div style="font-size:12px;color:var(--color-text-muted);font-weight:600;margin-bottom:3px;">오늘의 행동</div><div style="font-size:16px;font-weight:600;">보고는 오전 중에</div></div>
            <button style="border:1px solid var(--situation-work-border);background:var(--color-surface);color:var(--color-primary);font-size:13px;font-weight:600;padding:9px 16px;border-radius:999px;cursor:pointer;flex:none;">복사</button>
          </div>
        </div>
      </div>`;
}
