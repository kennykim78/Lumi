// SOURCE: 컴프 아트보드 **6h**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
export function reportArchiveStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">구매한 리포트</span><span style="font-size:13px;color:var(--color-primary);font-weight:600;">공유</span></div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          <!-- RC3-3 진입 카테고리 렌즈 콜아웃 · TL;DR 히어로 위 · 본문 15섹션과 별개 층 · 렌즈 문구 없는 로케일에서는 배지 포함 블록 전체 미표시 -->
          <div style="background:var(--report-lens-bg);border:1px solid var(--report-lens-border);border-radius:20px;padding:16px 18px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:14.5px;font-weight:700;color:var(--report-lens-title);letter-spacing:-0.01em;">'소개팅' 관점에서 본 두 사람</div>
            <div style="font-size:13.5px;line-height:1.6;color:var(--report-lens-body);">연애의 관점에서 이 결과를 읽으면, 민수랑 서연은 천천히 데워지는 결이에요. 오늘은 부담 없는 대화로 서로의 결을 하나씩 알아가 보세요.</div>
            <div style="display:flex;justify-content:flex-end;"><span style="font-size:11.5px;font-weight:600;color:var(--color-primary);background:var(--report-lens-badge-bg);border-radius:999px;padding:4px 10px;">연애</span></div>
          </div>
          <!-- TL;DR hero (1e 디자인 유지 · 유일한 그림자) -->
          <div style="background:var(--color-surface);border:1px solid var(--report-hero-card-border);border-radius:24px;padding:24px;box-shadow:0 14px 34px rgba(43,42,40,0.10);display:flex;flex-direction:column;gap:18px;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;"><span style="position:relative;width:118px;height:74px;display:inline-block;"><span style="position:absolute;left:52px;top:0;width:7px;height:7px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:59px;top:0;width:7px;height:7px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:55px;top:3px;width:8px;height:8px;background:var(--mascot-heart-antenna);transform:rotate(45deg);border-radius:2px;"></span><span style="position:absolute;left:18px;top:22px;width:48px;height:48px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:33px;top:40px;width:4.5px;height:4.5px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:44px;top:40px;width:4.5px;height:4.5px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:37px;top:46px;width:8px;height:5px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 9px 9px;"></span><span style="position:absolute;left:28px;top:45px;width:6px;height:4px;border-radius:50%;background:var(--mascot-moon-cheek);opacity:.7;"></span><span style="position:absolute;left:52px;top:18px;width:52px;height:52px;border-radius:50%;background:var(--share-mascot-partner-body);"></span><span style="position:absolute;left:69px;top:37px;width:4.5px;height:4.5px;border-radius:50%;background:var(--share-mascot-partner-ink);"></span><span style="position:absolute;left:82px;top:37px;width:4.5px;height:4.5px;border-radius:50%;background:var(--share-mascot-partner-ink);"></span><span style="position:absolute;left:73px;top:43px;width:9px;height:5px;border-bottom:2px solid var(--share-mascot-partner-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:90px;top:43px;width:6px;height:4px;border-radius:50%;background:var(--share-mascot-partner-cheek);opacity:.6;"></span></span><span style="font-size:12px;color:var(--color-text-faint);">나 × 민수</span></div>
            <div style="font-size:12px;color:var(--color-primary);font-weight:700;letter-spacing:0.02em;">이번 주 리포트 다시 보기 · 민수님</div>
            <div style="display:flex;align-items:baseline;gap:11px;">
              <span style="width:10px;height:10px;border-radius:50%;background:var(--token-good-fg);"></span>
              <span style="font-size:50px;font-weight:300;line-height:1;">82</span>
              <span style="font-size:15px;color:var(--color-text-muted);font-weight:500;">즐거운 관계</span>
            </div>
            <p style="margin:0;font-size:16px;line-height:1.6;color:var(--color-text);">민수님과 82점 — 즐거운 관계지만, 감정을 조금 아끼는 편이에요.</p>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--color-text-faint);margin-bottom:7px;"><span>0</span><span>100</span></div>
              <div style="height:8px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;">
                <div style="position:absolute;left:0;top:0;bottom:0;width:82%;background:var(--token-good-fg);border-radius:999px;"></div>
              </div>
            </div>
            <div style="background:var(--token-good-bg);border-radius:16px;padding:15px 16px;display:flex;align-items:center;gap:12px;">
              <div style="flex:1;"><div style="font-size:12px;color:var(--token-good-fg);font-weight:600;margin-bottom:3px;">이번 주 행동</div><div style="font-size:15px;font-weight:600;">먼저 안부 묻기</div></div>
              <button style="border:1px solid var(--people-detail-action-btn-border);background:var(--color-surface);color:var(--token-good-fg);font-size:13px;font-weight:600;padding:9px 16px;border-radius:999px;cursor:pointer;flex:none;">복사</button>
            </div>
          </div>
          <!-- 3줄 요약 (1e 유지) -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-good-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">함께 있을 때 편안함이 커요 — 신뢰가 관계의 바탕이에요</span></div>
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-mid-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">감정 표현은 서로 아끼는 편이에요</span></div>
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-good-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">먼저 다가가면 관계가 한 뼘 더 깊어져요</span></div>
          </div>
          <!-- 아카이브 차이: 접혀 있던 15섹션이 전부 펼쳐짐 -->
          <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--report-icon-lilac-bg);display:inline-flex;align-items:center;justify-content:center;flex:none;"><span style="width:9px;height:11px;border-radius:2px;background:var(--color-surface);border:1px solid var(--report-icon-lilac-line);"></span></span><span style="font-size:15px;font-weight:600;">총평</span></div>
              <p style="margin:0;font-size:13.5px;line-height:1.65;color:var(--color-text-muted);">둘은 곁에 있을 때 가장 편안한 사이예요. 큰 갈등 없이 오래 이어지지만, 마음을 먼저 꺼내는 데는 서로 조심스러워요.</p>
            </div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--token-good-bg);display:inline-flex;align-items:center;justify-content:center;flex:none;"><span style="display:flex;align-items:flex-end;gap:1.5px;"><span style="width:2px;height:5px;background:var(--token-good-fg);"></span><span style="width:2px;height:8px;background:var(--token-good-fg);"></span><span style="width:2px;height:11px;background:var(--token-good-fg);"></span></span></span><span style="font-size:15px;font-weight:600;">이번 주·이번 달 예보</span></div>
              <p style="margin:0 0 8px;font-size:13.5px;line-height:1.6;color:var(--color-text-muted);">이번 주 상승세 · 주말 지나며 결이 깊어져요. 이번 달은 잔잔히 안정적으로 흘러요.</p>
              <svg width="100%" height="46" viewBox="0 0 320 46" preserveAspectRatio="none" style="overflow:visible;"><polyline points="10,32 60,34 110,26 160,20 210,22 260,14 310,8" fill="none" stroke="var(--token-good-fg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="310" cy="8" r="4" fill="var(--token-good-fg)"/></svg>
            </div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--token-mid-bg);display:inline-flex;align-items:center;justify-content:center;flex:none;"><span style="display:grid;grid-template-columns:repeat(2,2.5px);gap:1.5px;"><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--token-mid-fg);"></span><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--token-mid-fg);"></span><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--token-mid-fg);"></span><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--token-mid-fg);"></span></span></span><span style="font-size:15px;font-weight:600;flex:1;">점수의 근거</span></div>
              <div style="display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;align-items:center;gap:10px;"><span style="font-size:12px;color:var(--color-text-muted);width:52px;">신뢰</span><span style="flex:1;height:6px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:88%;background:var(--token-good-fg);border-radius:999px;"></span></span></div>
                <div style="display:flex;align-items:center;gap:10px;"><span style="font-size:12px;color:var(--color-text-muted);width:52px;">감정표현</span><span style="flex:1;height:6px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:52%;background:var(--token-mid-fg);border-radius:999px;"></span></span></div>
                <div style="display:flex;align-items:center;gap:10px;"><span style="font-size:12px;color:var(--color-text-muted);width:52px;">리듬</span><span style="flex:1;height:6px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:76%;background:var(--token-good-fg);border-radius:999px;"></span></span></div>
              </div>
            </div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:11px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--report-icon-lilac-bg);display:inline-flex;align-items:center;justify-content:center;flex:none;"><span style="width:12px;height:8px;border-radius:4px;background:var(--color-surface);border:1px solid var(--report-icon-lilac-line);"></span></span><span style="font-size:15px;font-weight:600;">대화 가이드</span></div>
              <div style="background:var(--report-dialog-do-bg);border-radius:12px;padding:11px 14px;margin-bottom:9px;"><div style="font-size:11px;color:var(--token-good-fg);font-weight:600;margin-bottom:3px;">이런 말을 건네보세요</div><div style="font-size:13.5px;line-height:1.5;">"요즘 어떻게 지내? 문득 생각났어"</div></div>
              <div style="background:var(--report-dialog-avoid-bg);border-radius:12px;padding:11px 14px;"><div style="font-size:11px;color:var(--illus-rose-label);font-weight:600;margin-bottom:3px;">이런 말은 피하세요</div><div style="font-size:13.5px;line-height:1.5;">단정 짓듯 묻는 "왜 연락 안 했어?"</div></div>
            </div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--report-icon-rose-bg);display:inline-flex;align-items:center;justify-content:center;flex:none;"><span style="width:9px;height:11px;border-radius:2px;background:var(--color-surface);border:1px solid var(--report-icon-rose-line);border-left-width:2px;border-left-color:var(--report-icon-rose-accent);"></span></span><span style="font-size:15px;font-weight:600;">더 깊이 읽기</span></div>
              <p style="margin:0;font-size:13.5px;line-height:1.65;color:var(--color-text-muted);">연애로 보면 설렘보다 안정, 친구로 보면 오래 가는 사이, 일로 보면 서로를 받쳐주는 짝이에요. 시주로 본 관계 습관까지 담겨 있어요.</p>
            </div>
          </div>
          <div style="font-size:11px;color:var(--report-meta-faint);text-align:center;margin-top:2px;">생성 버전 · engine 1.4 · report pack 3</div>
      </div>`;
}
