// R3 step1 정적 이식 — 컴프 1e 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **1e**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
//   ※ 라이브 comp 파일이 시간의흐름 스파크라인 뒤에서 절단됨(1699줄=파일끝) → 이식본은 헤더~시간의흐름까지.
//      나머지 접힘 섹션/코치-발송 푸터는 R3 step3 실 ReportView 바인딩에서 채움.
// 프레임 제거 · hex→tokens.css 토큰 · 히어로 페어 마스코트=정식 SVG(mascot.js SHAPES moon+cloud, ReportView heroMascots 패턴).
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function reportCoachStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span>
          <span style="font-size:13px;color:var(--color-text-muted);">리포트</span>
          <span style="font-size:13px;color:var(--color-primary);font-weight:600;">공유</span>
        </div>
        <div style="padding:16px 24px 30px;display:flex;flex-direction:column;gap:20px;">
          <!-- TL;DR hero (유일한 그림자) -->
          <div style="background:var(--color-surface);border:1px solid #F1EEE8;border-radius:24px;padding:24px;box-shadow:0 14px 34px rgba(43,42,40,0.10);display:flex;flex-direction:column;gap:18px;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;"><span style="position:relative;width:118px;height:74px;display:inline-block;"><span style="position:absolute;left:52px;top:0;width:7px;height:7px;border-radius:50%;background:#D98BA6;"></span><span style="position:absolute;left:59px;top:0;width:7px;height:7px;border-radius:50%;background:#D98BA6;"></span><span style="position:absolute;left:55px;top:3px;width:8px;height:8px;background:#D98BA6;transform:rotate(45deg);border-radius:2px;"></span><span style="position:absolute;left:18px;top:22px;width:48px;height:48px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:33px;top:40px;width:4.5px;height:4.5px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:44px;top:40px;width:4.5px;height:4.5px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:37px;top:46px;width:8px;height:5px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 9px 9px;"></span><span style="position:absolute;left:28px;top:45px;width:6px;height:4px;border-radius:50%;background:var(--mascot-moon-cheek);opacity:.7;"></span><span style="position:absolute;left:52px;top:18px;width:52px;height:52px;border-radius:50%;background:var(--share-mascot-partner-body);"></span><span style="position:absolute;left:69px;top:37px;width:4.5px;height:4.5px;border-radius:50%;background:var(--share-mascot-partner-ink);"></span><span style="position:absolute;left:82px;top:37px;width:4.5px;height:4.5px;border-radius:50%;background:var(--share-mascot-partner-ink);"></span><span style="position:absolute;left:73px;top:43px;width:9px;height:5px;border-bottom:2px solid var(--share-mascot-partner-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:90px;top:43px;width:6px;height:4px;border-radius:50%;background:var(--share-mascot-partner-cheek);opacity:.6;"></span></span><span style="font-size:12px;color:var(--color-text-faint);">나 × 민수</span></div>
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

          <!-- 3줄 요약 -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-good-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">함께 있을 때 편안함이 커요 — 신뢰가 관계의 바탕이에요</span></div>
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:#C9A14B;margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">감정 표현은 서로 아끼는 편이에요</span></div>
            <div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:var(--token-good-fg);margin-top:7px;flex:none;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">먼저 다가가면 관계가 한 뼘 더 깊어져요</span></div>
          </div>

          <!-- 접힌 섹션 그룹 -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <!-- 총평 (펼침) -->
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;"><span style="display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--situation-bored);"></span><span style="position:absolute;left:7px;top:6px;width:10px;height:12px;border-radius:2px;background:#fff;border:1px solid var(--report-icon-lilac-line);"></span><span style="position:absolute;left:9px;top:9px;width:6px;height:1.5px;background:#A99ED0;"></span><span style="position:absolute;left:9px;top:12px;width:6px;height:1.5px;background:#A99ED0;"></span></span>총평</span><span style="color:var(--color-text-faint);font-size:15px;">﹀</span></div>
              <p style="margin:0;font-size:14.5px;line-height:1.65;color:var(--color-text-muted);">둘은 곁에 있을 때 가장 편안한 사이예요. 큰 갈등 없이 오래 이어지는 관계지만, 마음을 먼저 꺼내는 데는 서로 조심스러워요. 이번 주엔 민수님이 한 걸음 먼저 다가가 보면 좋겠어요.</p>
            </div>
            <!-- 이번 주·이번 달 예보 (펼침 · 스파크라인) -->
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
            <!-- collapsed rows -->
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;overflow:hidden;">
              <div style="padding:18px 20px;display:flex;align-items:center;justify-content:space-between;"><span style="display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--token-mid-bg);"></span><span style="position:absolute;left:6px;top:8px;width:3px;height:3px;border-radius:50%;background:#C9A14B;"></span><span style="position:absolute;left:10.5px;top:8px;width:3px;height:3px;border-radius:50%;background:#C9A14B;"></span><span style="position:absolute;left:15px;top:8px;width:3px;height:3px;border-radius:50%;background:#C9A14B;"></span><span style="position:absolute;left:8px;top:13px;width:3px;height:3px;border-radius:50%;background:#C9A14B;"></span><span style="position:absolute;left:13px;top:13px;width:3px;height:3px;border-radius:50%;background:#C9A14B;"></span></span>점수의 근거</span><span style="color:var(--color-text-faint);font-size:18px;">›</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:18px 20px;display:flex;align-items:center;justify-content:space-between;"><span style="display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--situation-bored);"></span><span style="position:absolute;left:5px;top:7px;width:14px;height:9px;border-radius:5px;background:#fff;border:1px solid var(--report-icon-lilac-line);"></span><span style="position:absolute;left:8px;top:14px;width:5px;height:5px;background:#fff;border-right:1px solid var(--report-icon-lilac-line);border-bottom:1px solid var(--report-icon-lilac-line);transform:rotate(45deg);"></span></span>대화 가이드</span><span style="color:var(--color-text-faint);font-size:18px;">›</span></div>
              <div style="height:1px;background:var(--color-border);"></div>
              <div style="padding:18px 20px;display:flex;align-items:center;justify-content:space-between;"><span style="display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;"><span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:#F2E8F0;"></span><span style="position:absolute;left:7px;top:6px;width:11px;height:13px;border-radius:2px;background:#fff;border:1px solid var(--report-icon-rose-line);"></span><span style="position:absolute;left:9px;top:6px;width:1.5px;height:13px;background:var(--report-icon-rose-accent);"></span></span>더 깊이 읽기</span><span style="color:var(--color-text-faint);font-size:18px;">›</span></div>
            </div>
          </div>
        </div>
      </div>`;
}
