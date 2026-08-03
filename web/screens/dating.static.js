// R3 step1 정적 이식 — 컴프 3c 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **3c**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function datingStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="background:linear-gradient(var(--situation-date),rgba(248,227,234,0));padding:32px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">소개팅</span><span style="font-size:13px;color:var(--color-primary);font-weight:600;">공유</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:16px;margin-top:10px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;left:26px;top:2px;width:7px;height:7px;border-radius:50%;background:#D98BA6;"></span><span style="position:absolute;left:31px;top:2px;width:7px;height:7px;border-radius:50%;background:#D98BA6;"></span><span style="position:absolute;left:28px;top:5px;width:7px;height:7px;background:#D98BA6;transform:rotate(45deg);"></span><span style="position:absolute;left:9px;top:14px;width:46px;height:46px;border-radius:50%;background:var(--mascot-heart-body);"></span><span style="position:absolute;left:21px;top:33px;width:6px;height:6px;border-radius:50%;background:var(--mascot-heart-ink);"></span><span style="position:absolute;left:38px;top:33px;width:6px;height:6px;border-radius:50%;background:var(--mascot-heart-ink);"></span><span style="position:absolute;left:14px;top:39px;width:9px;height:6px;border-radius:50%;background:var(--mascot-heart-cheek);"></span><span style="position:absolute;left:42px;top:39px;width:9px;height:6px;border-radius:50%;background:var(--mascot-heart-cheek);"></span><span style="position:absolute;left:28px;top:42px;width:9px;height:5px;border-bottom:2px solid var(--mascot-heart-ink);border-radius:0 0 10px 10px;"></span></span>
            <h1 style="font-size:23px;font-weight:600;margin:0;letter-spacing:-0.02em;text-align:center;line-height:1.35;">오늘은 먼저<br>말 걸기 좋은 날</h1>
          </div>
        </div>
        <div style="padding:20px 24px 28px;display:flex;flex-direction:column;gap:26px;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
            <div style="display:flex;align-items:baseline;gap:10px;"><span style="width:10px;height:10px;border-radius:50%;background:var(--token-good-fg);"></span><span style="font-size:56px;font-weight:300;line-height:1;">76</span></div>
            <div style="font-size:13px;color:var(--color-text-faint);">오늘의 케미 점수</div>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:16px;">
            <div style="font-size:15px;font-weight:600;">잘 맞는 5가지</div>
            <div style="font-size:12.5px;color:var(--color-text-faint);line-height:1.55;">대화·취향·에너지·가치관·거리감 다섯 갈래로 봤어요</div>
            <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">대화</span><div style="flex:1;height:8px;background:var(--color-surface-alt);border-radius:999px;overflow:hidden;"><div style="width:82%;height:100%;background:var(--token-good-fg);border-radius:999px;"></div></div><span style="font-size:14px;width:22px;text-align:right;">82</span></div>
            <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">취향</span><div style="flex:1;height:8px;background:var(--color-surface-alt);border-radius:999px;overflow:hidden;"><div style="width:74%;height:100%;background:var(--token-good-fg);border-radius:999px;"></div></div><span style="font-size:14px;width:22px;text-align:right;">74</span></div>
            <div style="position:relative;">
              <div style="display:flex;flex-direction:column;gap:14px;filter:blur(4px);opacity:.65;">
                <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">에너지</span><div style="flex:1;height:8px;background:var(--color-surface-alt);border-radius:999px;overflow:hidden;"><div style="width:60%;height:100%;background:var(--token-mid-fg);border-radius:999px;"></div></div><span style="font-size:14px;width:22px;text-align:right;">63</span></div>
                <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">가치관</span><div style="flex:1;height:8px;background:var(--color-surface-alt);border-radius:999px;overflow:hidden;"><div style="width:70%;height:100%;background:var(--token-good-fg);border-radius:999px;"></div></div><span style="font-size:14px;width:22px;text-align:right;">71</span></div>
                <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">거리감</span><div style="flex:1;height:8px;background:var(--color-surface-alt);border-radius:999px;overflow:hidden;"><div style="width:55%;height:100%;background:var(--token-caution-fg);border-radius:999px;"></div></div><span style="font-size:14px;width:22px;text-align:right;">58</span></div>
              </div>
              <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;">
                <span style="position:relative;width:18px;height:16px;display:inline-block;"><span style="position:absolute;left:3px;top:0;width:12px;height:9px;border:2px solid var(--token-caution-fg);border-bottom:none;border-radius:6px 6px 0 0;"></span><span style="position:absolute;left:0;bottom:0;width:18px;height:11px;border-radius:3px;background:var(--token-caution-fg);"></span></span>
                <span style="font-size:13px;color:var(--date-lock-text);font-weight:600;background:rgba(251,250,247,0.85);padding:4px 12px;border-radius:999px;">남은 분석 3개가 기다려요</span>
              </div>
            </div>
          </div>
          <div style="background:var(--situation-date);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:12px;color:var(--color-text-muted);font-weight:600;">첫 문장 추천</div>
            <div style="font-size:16px;line-height:1.5;">"주말엔 보통 뭐 하면서 쉬세요?"</div>
            <button style="align-self:flex-start;border:1px solid var(--date-firstline-btn-border);background:var(--color-surface);color:var(--illus-rose-label);font-size:14px;font-weight:600;padding:10px 18px;border-radius:999px;cursor:pointer;">한 문장 복사</button>
          </div>
          <!-- 정식 편입: 오늘의 온도 · 먼저 다가가기 좋은 순간 (첫 문장 복사 아래 · 저장 행 앞 / 우리 케미 신호는 self 오염으로 제외) · dating.js [data-slot="pending"] -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:var(--situation-date);border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:12px;">
              <div style="font-size:13px;color:var(--illus-rose-label);font-weight:600;">오늘의 온도</div>
              <div style="display:flex;align-items:baseline;gap:9px;"><span style="font-size:30px;font-weight:300;color:#C4718D;line-height:1;">따뜻함</span><span style="font-size:13px;color:var(--color-text-faint);">서로 편안한 결이에요</span></div>
              <div style="height:8px;background:var(--date-temp-track);border-radius:999px;overflow:hidden;"><div style="width:68%;height:100%;background:linear-gradient(90deg,var(--mascot-heart-body),#C4718D);border-radius:999px;"></div></div>
            </div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:16px;font-weight:600;">먼저 다가가기 좋은 순간</div>
              <div style="font-size:13px;color:var(--color-text-faint);">오늘 이 타이밍을 살려보세요</div>
              <div style="font-size:15px;line-height:1.55;margin-top:4px;">오늘은 서로 여유를 주는 게 좋아요</div>
            </div>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="width:40px;height:40px;border-radius:50%;background:var(--situation-date);color:#C4718D;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">예</span>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">예나</div><div style="font-size:12.5px;color:var(--color-text-faint);margin-top:1px;">저장해두면 매일 흐름을 볼 수 있어요</div></div>
            </div>
            <div style="display:flex;gap:10px;">
              <div style="flex:1;background:var(--color-surface);border:1px solid var(--color-border);border-radius:14px;padding:12px 14px;display:flex;align-items:center;"><span style="font-size:14px;color:var(--color-text);flex:1;">연인</span><span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid var(--color-text-faint);"></span></div>
              <button style="flex:none;background:#C4718D;border:none;color:#fff;font-size:14px;font-weight:600;padding:0 22px;border-radius:14px;cursor:pointer;">저장하기</button>
            </div>
          </div>
          <button style="width:100%;background:var(--color-primary);border:none;color:#fff;font-size:15px;font-weight:600;padding:16px;border-radius:999px;cursor:pointer;">자세한 리포트 보기</button>
        </div>
      </div>`;
}
