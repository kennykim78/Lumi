// R3 step1 정적 이식 — 컴프 8c·8c2 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **8c**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// 프레임 제거 · hex→tokens.css 토큰 · 헤더 마스코트=정식 SVG(mascot.js SHAPES.cloud).
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).

const CLOUD_SVG =
  '<svg viewBox="0 0 54 54" width="60" height="52" role="img" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/><ellipse cx="38" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/></svg>';

// 8c · 친구 두 사람(나와 친구) 진입.
export function friendEntryStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-bond),rgba(230,240,226,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">친구</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:66px;height:56px;flex:none;display:inline-block;">${CLOUD_SVG}</span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">친구와의 케미</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">친구와 오늘 얼마나 잘 맞는지 함께 볼까요?</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          <div style="background:var(--color-surface-alt);border-radius:14px;padding:4px;display:flex;gap:4px;">
            <span style="flex:1;text-align:center;background:var(--color-surface);color:var(--token-good-fg);font-size:13.5px;font-weight:600;padding:9px;border-radius:11px;box-shadow:var(--elevation-soft);">나와 친구</span>
            <span style="flex:1;text-align:center;color:var(--color-text-muted);font-size:13.5px;font-weight:600;padding:9px;">친구와 친구</span>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">나</span>내 정보</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">예</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">예나</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">1995. 11. 02</div></div>
              <span style="font-size:13px;color:var(--color-primary);font-weight:600;">수정</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--color-surface-alt);color:var(--color-text-faint);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">친</span>친구 생년월일</div>
            <div style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:15px 20px;display:flex;align-items:baseline;gap:6px;"><span style="font-size:26px;font-weight:300;color:var(--color-text-faint);">YYYY.MM.DD</span><span style="width:2px;height:24px;background:var(--color-primary);margin-left:auto;animation:yeonaPulse 1.1s ease-in-out infinite;"></span></div>
          </div>
          <button style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;margin-top:2px;">함께 케미 보기</button>
          <div style="display:flex;align-items:center;gap:12px;"><span style="flex:1;height:1px;background:var(--color-border);"></span><span style="font-size:12px;color:var(--color-text-faint);">또는</span><span style="flex:1;height:1px;background:var(--color-border);"></span></div>
          <button style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">혼자 시작하기</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">혼자 시작하면 내 케미부터 보고, 친구는 링크로 초대해요</div>
        </div>
      </div>`;
}

// 8c2 · "친구와 친구" 선택 시(내 정보 대신 친구 A·B).
export function friendEntryPairStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-bond),rgba(230,240,226,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">친구</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:78px;height:56px;flex:none;display:inline-block;">
              <span style="position:absolute;left:0;top:4px;width:52px;height:44px;display:inline-block;"><svg viewBox="0 0 54 54" width="52" height="44" role="img" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
              <span style="position:absolute;right:0;top:0;width:46px;height:40px;display:inline-block;"><svg viewBox="0 0 54 54" width="46" height="40" role="img" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--illus-friend-animal2)"/><circle cx="19" cy="23" r="11" fill="var(--illus-friend-animal2)"/><circle cx="38" cy="21" r="12" fill="var(--illus-friend-animal2)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--illus-friend-animal2-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--illus-friend-animal2-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--illus-friend-animal2-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            </span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">친구끼리의 케미</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">두 친구가 오늘 얼마나 잘 맞는지 봐드려요</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          <div style="background:var(--color-surface-alt);border-radius:14px;padding:4px;display:flex;gap:4px;">
            <span style="flex:1;text-align:center;color:var(--color-text-muted);font-size:13.5px;font-weight:600;padding:9px;">나와 친구</span>
            <span style="flex:1;text-align:center;background:var(--color-surface);color:var(--token-good-fg);font-size:13.5px;font-weight:600;padding:9px;border-radius:11px;box-shadow:var(--elevation-soft);">친구와 친구</span>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">A</span>친구 A 생년월일</div>
            <div style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:15px 20px;display:flex;align-items:baseline;gap:6px;"><span style="font-size:26px;font-weight:300;">1994.05.20</span><span style="width:2px;height:24px;background:var(--color-primary);margin-left:auto;animation:yeonaPulse 1.1s ease-in-out infinite;"></span></div>
            <div style="margin-top:8px;background:var(--color-surface-alt);border-radius:14px;padding:10px 14px;display:flex;align-items:center;gap:8px;"><span style="font-size:12px;color:var(--color-text-faint);flex:1;">저장된 사람에서 불러오기</span><span style="font-size:12px;color:var(--token-good-fg);font-weight:600;">태호 · 지훈 …</span></div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">B</span>친구 B 생년월일</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:15px 20px;display:flex;align-items:baseline;"><span style="font-size:26px;font-weight:300;color:var(--color-text-faint);">YYYY.MM.DD</span></div>
          </div>
          <button style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;margin-top:2px;">두 친구 케미 보기</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">내 정보 대신 두 친구의 생년월일로 케미를 계산해요</div>
        </div>
      </div>`;
}
