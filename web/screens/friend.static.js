// R3 step1 정적 이식 — 컴프 3a 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **3a**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function friendStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="background:linear-gradient(var(--situation-bond),rgba(230,240,226,0));padding:32px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">친구</span><span style="font-size:13px;color:var(--color-primary);font-weight:600;">공유</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;left:5px;top:24px;width:54px;height:28px;border-radius:16px;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:10px;top:14px;width:26px;height:26px;border-radius:50%;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:31px;top:10px;width:28px;height:28px;border-radius:50%;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:22px;top:31px;width:6px;height:6px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:38px;top:31px;width:6px;height:6px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:28px;top:37px;width:10px;height:6px;border-bottom:2px solid var(--mascot-cloud-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:16px;top:37px;width:7px;height:5px;border-radius:50%;background:var(--mascot-cloud-cheek);opacity:.7;"></span><span style="position:absolute;left:43px;top:37px;width:7px;height:5px;border-radius:50%;background:var(--mascot-cloud-cheek);opacity:.7;"></span></span>
            <div style="text-align:center;"><div style="font-size:13px;color:var(--color-text-muted);margin-bottom:4px;">오늘 제일 웃길 사람</div><div style="font-size:26px;font-weight:600;letter-spacing:-0.02em;">민수</div></div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
              <div style="display:flex;gap:8px;">
                <span style="display:inline-flex;align-items:center;gap:6px;background:var(--token-good-fg);color:#fff;border-radius:999px;padding:8px 15px;font-size:13px;font-weight:600;"><span style="position:relative;width:14px;height:13px;display:inline-block;"><span style="position:absolute;left:4px;top:0;width:6px;height:6px;border-radius:50%;background:#fff;"></span><span style="position:absolute;left:1px;top:6px;width:12px;height:7px;border-radius:6px 6px 0 0;background:#fff;"></span></span>남</span>
                <span style="display:inline-flex;align-items:center;gap:6px;background:var(--color-surface);border:1px solid var(--situation-bond-surface);color:#B5738A;border-radius:999px;padding:8px 15px;font-size:13px;font-weight:600;"><span style="position:relative;width:14px;height:13px;display:inline-block;"><span style="position:absolute;left:4px;top:0;width:6px;height:6px;border-radius:50%;background:#D98BA6;"></span><span style="position:absolute;left:1px;top:6px;width:12px;height:7px;border-radius:6px 6px 0 0;background:#D98BA6;"></span></span>여</span>
                <span style="display:inline-flex;align-items:center;gap:6px;background:var(--color-surface);border:1px solid var(--situation-bond-surface);color:var(--color-text-faint);border-radius:999px;padding:8px 15px;font-size:13px;font-weight:600;"><span style="width:14px;height:14px;border-radius:50%;border:1.5px solid #C4BFB6;display:inline-flex;align-items:center;justify-content:center;font-size:9px;color:var(--color-text-faint);">?</span>미선택</span>
              </div>
              <div style="display:flex;align-items:center;gap:7px;"><span style="position:relative;width:13px;height:13px;display:inline-block;"><span style="position:absolute;left:5px;top:0;width:3px;height:13px;background:var(--token-mid-fg);border-radius:2px;"></span><span style="position:absolute;left:0;top:5px;width:13px;height:3px;background:var(--token-mid-fg);border-radius:2px;"></span></span><span style="font-size:12px;color:var(--color-text-muted);">성별을 고르면 우정 케미를 더 정확히 풀어드려요</span></div>
            </div>
          </div>
        </div>
        <div style="padding:16px 24px 28px;display:flex;flex-direction:column;gap:20px;">
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;align-items:center;gap:16px;">
            <div style="flex:1;"><div style="font-size:13px;color:var(--color-text-muted);margin-bottom:6px;">우정 지수</div><div style="font-size:14px;color:var(--color-text);">만나면 시간 순삭이에요</div></div>
            <div style="display:flex;align-items:baseline;gap:8px;"><span style="width:10px;height:10px;border-radius:50%;background:var(--token-good-fg);"></span><span style="font-size:52px;font-weight:300;line-height:1;">88</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;"><div style="display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;margin-bottom:5px;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--token-mid-bg);"></span><span style="position:absolute;left:6px;top:8px;width:3.5px;height:3.5px;border-radius:50%;background:var(--token-mid-fg);"></span><span style="position:absolute;left:14px;top:8px;width:3.5px;height:3.5px;border-radius:50%;background:var(--token-mid-fg);"></span><span style="position:absolute;left:7px;top:12px;width:10px;height:6px;border-bottom:2px solid var(--token-mid-fg);border-radius:0 0 10px 10px;"></span></span>웃음 코드가 비슷해요</div><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">같은 포인트에서 동시에 빵 터지는 사이</div></div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;"><div style="display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;margin-bottom:5px;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--situation-bond);"></span><span style="position:absolute;left:10px;top:4px;width:4px;height:16px;background:var(--token-good-fg);border-radius:2px;"></span><span style="position:absolute;left:4px;top:10px;width:16px;height:4px;background:var(--token-good-fg);border-radius:2px;"></span></span>텐션이 잘 붙어요</div><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">말 안 해도 합이 척척 맞는 날</div></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:15px;font-weight:600;padding-left:2px;">오늘 친구와 함께하면 좋을 것</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;display:flex;align-items:flex-start;gap:16px;">
              <span style="position:relative;width:52px;height:42px;flex:none;display:inline-block;">
                <span style="position:absolute;left:20px;top:0;width:11px;height:10px;background:var(--illus-friend-sprout);transform:rotate(45deg);border-radius:2px;"></span>
                <span style="position:absolute;left:22px;top:2px;width:9px;height:9px;background:var(--illus-friend-sprout);border-radius:50%;"></span>
                <span style="position:absolute;left:0;top:14px;width:26px;height:16px;border-radius:11px;background:var(--mascot-cloud-body);"></span>
                <span style="position:absolute;left:3px;top:9px;width:13px;height:13px;border-radius:50%;background:var(--mascot-cloud-body);"></span>
                <span style="position:absolute;left:13px;top:7px;width:14px;height:14px;border-radius:50%;background:var(--mascot-cloud-body);"></span>
                <span style="position:absolute;left:9px;top:15px;width:3px;height:3px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:17px;top:15px;width:3px;height:3px;border-radius:50%;background:var(--mascot-cloud-ink);"></span>
                <span style="position:absolute;left:26px;top:18px;width:24px;height:15px;border-radius:10px;background:var(--mascot-cloud-plant-body);"></span>
                <span style="position:absolute;left:29px;top:13px;width:12px;height:12px;border-radius:50%;background:var(--mascot-cloud-plant-body);"></span>
                <span style="position:absolute;left:38px;top:11px;width:13px;height:13px;border-radius:50%;background:var(--mascot-cloud-plant-body);"></span>
                <span style="position:absolute;left:34px;top:18px;width:3px;height:3px;border-radius:50%;background:var(--mascot-cloud-plant-leaf);"></span><span style="position:absolute;left:42px;top:18px;width:3px;height:3px;border-radius:50%;background:var(--mascot-cloud-plant-leaf);"></span>
              </span>
              <div style="font-size:14px;color:var(--color-text-muted);line-height:1.6;">서로의 요즘 관심사를 하나씩 소개해보세요. 상대의 세계를 엿보는 시간이 오늘의 우정을 한층 넓혀줍니다.</div>
            </div>
          </div>
          <div style="background:var(--situation-bond);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:12px;color:var(--color-text-muted);font-weight:600;">오늘의 행동</div>
            <div style="font-size:16px;line-height:1.5;">아껴둔 그 짤, 보낼 타이밍은 바로 지금!</div>
            <button style="align-self:flex-start;border:1px solid var(--situation-bond-border);background:var(--color-surface);color:var(--token-good-fg);font-size:14px;font-weight:600;padding:10px 18px;border-radius:999px;cursor:pointer;">한 문장 복사</button>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="width:40px;height:40px;border-radius:50%;background:#E3F1EC;color:var(--token-good-fg);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">민</span>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">민수</div><div style="font-size:12.5px;color:var(--color-text-faint);margin-top:1px;">저장해두면 매일 흐름을 볼 수 있어요</div></div>
            </div>
            <div style="display:flex;gap:10px;">
              <div style="flex:1;background:var(--color-surface);border:1px solid var(--color-border);border-radius:14px;padding:12px 14px;display:flex;align-items:center;"><span style="font-size:14px;color:var(--color-text);flex:1;">친구</span><span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid var(--color-text-faint);"></span></div>
              <button style="flex:none;background:var(--token-good-fg);border:none;color:#fff;font-size:14px;font-weight:600;padding:0 22px;border-radius:14px;cursor:pointer;">저장하기</button>
            </div>
          </div>
          <a href="#6g" style="text-decoration:none;width:100%;background:var(--color-primary);color:#fff;font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;text-align:center;box-sizing:border-box;">민수와의 관계 리포트 보기</a>
          <button style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">민수도 불러서 같이 확인하기</button>
        </div>
      </div>`;
}
