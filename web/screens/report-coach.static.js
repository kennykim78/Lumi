// R3 step1 정적 이식 — 컴프 1e 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **1e**. 매핑 단일 출처 = `.Lumi_doc/lumi-comp-mirror-map.md`
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
//   ※ 라이브 comp 파일이 시간의흐름 스파크라인 뒤에서 절단됨(1699줄=파일끝) → 이식본은 헤더~시간의흐름까지.
//      나머지 접힘 섹션/코치-발송 푸터는 R3 step3 실 ReportView 바인딩에서 채움.
// 프레임 제거 · hex→tokens.css 토큰 · 히어로 페어 마스코트=정식 SVG(mascot.js SHAPES moon+cloud, ReportView heroMascots 패턴).
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function reportCoachStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span>
          <span style="font-size:13px;color:var(--color-text-muted);">리포트</span>
          <span style="font-size:13px;color:var(--color-primary);font-weight:600;">공유</span>
        </div>
        <div style="padding:16px 24px 30px;display:flex;flex-direction:column;gap:20px;">
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:24px;padding:24px;box-shadow:var(--elevation-float);display:flex;flex-direction:column;gap:18px;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
              <span style="display:inline-flex;align-items:center;gap:8px;">
                <svg viewBox="0 0 54 54" width="52" height="52" role="img" aria-hidden="true"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg>
                <span style="font-size:13px;color:var(--color-text-faint);">×</span>
                <svg viewBox="0 0 54 54" width="52" height="52" role="img" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/><ellipse cx="38" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/></svg>
              </span>
              <span style="font-size:12px;color:var(--color-text-faint);">나 × 민수</span>
            </div>
            <div style="font-size:12px;color:var(--color-primary);font-weight:700;letter-spacing:0.02em;">이번 주 코치 · 민수님</div>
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
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-good-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">함께 있을 때 편안함이 커요 — 신뢰가 관계의 바탕이에요</span></div>
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-mid-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">감정 표현은 서로 아끼는 편이에요</span></div>
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-good-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">먼저 다가가면 관계가 한 뼘 더 깊어져요</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;"><span style="display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--situation-bored);"></span><span style="position:absolute;left:7px;top:6px;width:10px;height:12px;border-radius:2px;background:var(--color-surface);border:1px solid var(--illus-number-frame);"></span><span style="position:absolute;left:9px;top:9px;width:6px;height:1.5px;background:var(--illus-number-label);"></span><span style="position:absolute;left:9px;top:12px;width:6px;height:1.5px;background:var(--illus-number-label);"></span></span>총평</span><span style="color:var(--color-text-faint);font-size:15px;">﹀</span></div>
              <p style="margin:0;font-size:14.5px;line-height:1.65;color:var(--color-text-muted);">둘은 곁에 있을 때 가장 편안한 사이예요. 큰 갈등 없이 오래 이어지는 관계지만, 마음을 먼저 꺼내는 데는 서로 조심스러워요. 이번 주엔 민수님이 한 걸음 먼저 다가가 보면 좋겠어요.</p>
            </div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;"><span style="display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--token-good-bg);"></span><span style="position:absolute;left:6px;top:14px;width:3.5px;height:3.5px;border-radius:50%;background:var(--token-good-fg);"></span><span style="position:absolute;left:10.5px;top:10px;width:3.5px;height:3.5px;border-radius:50%;background:var(--token-good-fg);"></span><span style="position:absolute;left:15px;top:6px;width:3.5px;height:3.5px;border-radius:50%;background:var(--token-good-fg);"></span></span>이번 주·이번 달 예보</span><span style="color:var(--color-text-faint);font-size:15px;">﹀</span></div>
              <div style="font-size:12.5px;color:var(--color-text-faint);margin-bottom:14px;">이번 주 상승세 · 오늘이 가장 좋아요</div>
              <svg width="100%" height="76" viewBox="0 0 340 76" preserveAspectRatio="none" style="overflow:visible;">
                <polyline points="20,47 70,50 120,41 170,32 220,35 270,25 320,14" fill="none" stroke="var(--token-good-fg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="20" cy="47" r="3" fill="var(--color-surface)" stroke="var(--token-good-fg)" stroke-width="2"/>
                <circle cx="70" cy="50" r="3" fill="var(--color-surface)" stroke="var(--token-good-fg)" stroke-width="2"/>
                <circle cx="120" cy="41" r="3" fill="var(--color-surface)" stroke="var(--token-good-fg)" stroke-width="2"/>
                <circle cx="170" cy="32" r="3" fill="var(--color-surface)" stroke="var(--token-good-fg)" stroke-width="2"/>
                <circle cx="220" cy="35" r="3" fill="var(--color-surface)" stroke="var(--token-good-fg)" stroke-width="2"/>
                <circle cx="270" cy="25" r="3" fill="var(--color-surface)" stroke="var(--token-good-fg)" stroke-width="2"/>
                <circle cx="320" cy="14" r="5" fill="var(--token-good-fg)"/>
                <text x="20" y="63" font-size="9" fill="var(--color-text-faint)" text-anchor="middle" font-family="Noto Sans KR">60</text>
                <text x="70" y="66" font-size="9" fill="var(--color-text-faint)" text-anchor="middle" font-family="Noto Sans KR">58</text>
                <text x="120" y="57" font-size="9" fill="var(--color-text-faint)" text-anchor="middle" font-family="Noto Sans KR">64</text>
                <text x="170" y="48" font-size="9" fill="var(--color-text-faint)" text-anchor="middle" font-family="Noto Sans KR">70</text>
                <text x="220" y="51" font-size="9" fill="var(--color-text-faint)" text-anchor="middle" font-family="Noto Sans KR">68</text>
                <text x="270" y="41" font-size="9" fill="var(--color-text-faint)" text-anchor="middle" font-family="Noto Sans KR">75</text>
                <text x="320" y="8" font-size="10" fill="var(--token-good-fg)" text-anchor="middle" font-weight="700" font-family="Noto Sans KR">82</text>
              </svg>
              <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--color-text-faint);margin-top:8px;"><span>목</span><span>금</span><span>토</span><span>일</span><span>월</span><span>화</span><span style="color:var(--token-good-fg);font-weight:600;">오늘</span></div>
            </div>
          </div>
        </div>
      </div>`;
}
