// R3 step1 정적 이식 — 컴프 1d 아트보드 목업 그대로 (로직 0·기존 코드 참조 0).
// SOURCE: 컴프 아트보드 **1d**. 매핑 단일 출처 = .Lumi_doc/lumi-comp-mirror-map.md
//   (라인 범위는 적지 않는다 — 라이브가 커질 때마다 썩어 다음 오독의 근거가 된다.)
// t() 키 추출·엔진 슬롯 바인딩·로직 연결은 R3 step3(승인 후).
export function todayStaticHtml() {
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text)">
        <div style="background:linear-gradient(var(--situation-bored),rgba(237,234,247,0));padding:32px 24px 10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:24px;color:var(--color-text-muted);line-height:1;">‹</span>
            <span style="font-size:13px;color:var(--color-text-muted);">오늘</span>
            <span style="width:16px;"></span>
          </div>
          <div style="display:flex;justify-content:center;margin-top:8px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;right:2px;top:2px;width:9px;height:9px;background:var(--element-earth);border-radius:2px;transform:rotate(45deg);"></span><span style="position:absolute;left:8px;top:10px;width:48px;height:48px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:22px;top:31px;width:9px;height:6px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:37px;top:31px;width:9px;height:6px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:17px;top:38px;width:8px;height:5px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:42px;top:38px;width:8px;height:5px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:28px;top:40px;width:9px;height:6px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 10px 10px;"></span></span>
          </div>
        </div>
        <div style="padding:12px 24px 28px;display:flex;flex-direction:column;gap:24px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:10px;">6월 30일 수요일 · 오늘의 나</div>
            <h1 style="font-size:27px;font-weight:600;margin:0 0 18px;letter-spacing:-0.02em;line-height:1.3;">오늘은 잔잔하게<br>흐르는 날</h1>
            <div style="display:flex;align-items:baseline;gap:11px;">
              <span style="width:10px;height:10px;border-radius:50%;background:var(--element-earth);display:inline-block;"></span>
              <span style="font-size:54px;font-weight:300;line-height:1;">64</span>
              <span style="font-size:14px;color:var(--color-text-faint);">/100 · 보통</span>
            </div>
          </div>

          <!-- 오행 밸런스 도넛 -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:4px;">오행 밸런스</div>
            <div style="font-size:12.5px;color:var(--color-text-faint);margin-bottom:18px;">오늘 기운이 골고루 안정적이에요</div>
            <div style="display:flex;align-items:center;gap:22px;">
              <div style="width:126px;height:126px;border-radius:50%;flex:none;background:conic-gradient(var(--element-wood) 0 24%,var(--element-fire) 24% 42%,var(--element-earth) 42% 70%,var(--element-metal) 70% 84%,var(--element-water) 84% 100%);display:flex;align-items:center;justify-content:center;">
                <div style="width:84px;height:84px;border-radius:50%;background:var(--color-surface);display:flex;flex-direction:column;align-items:center;justify-content:center;"><span style="font-size:11px;color:var(--color-text-faint);">균형</span><span style="font-size:15px;font-weight:600;">안정적</span></div>
              </div>
              <div style="flex:1;display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:var(--element-wood);"></span><span style="font-size:14px;flex:1;">목</span><span style="font-size:14px;color:var(--color-text-muted);">24</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:var(--element-fire);"></span><span style="font-size:14px;flex:1;">화</span><span style="font-size:14px;color:var(--color-text-muted);">18</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:var(--element-earth);"></span><span style="font-size:14px;flex:1;">토</span><span style="font-size:14px;color:var(--color-text-muted);">28</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:var(--element-metal);"></span><span style="font-size:14px;flex:1;">금</span><span style="font-size:14px;color:var(--color-text-muted);">14</span></div>
                <div style="display:flex;align-items:center;gap:9px;"><span style="width:9px;height:9px;border-radius:50%;background:var(--element-water);"></span><span style="font-size:14px;flex:1;">수</span><span style="font-size:14px;color:var(--color-text-muted);">16</span></div>
              </div>
            </div>
          </div>

          <!-- 오늘 만나면 좋을 사람 -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:15px;font-weight:600;">오늘 만나면 좋을 사람</div>
            <div style="align-self:flex-start;background:var(--token-good-bg);color:var(--element-wood);font-size:13px;font-weight:600;padding:7px 13px;border-radius:999px;">🌙 말띠와 결이 좋아요 (육합)</div>
            <div style="display:flex;align-items:center;gap:12px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--token-good-bg);color:var(--element-wood);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">민</div>
              <span style="font-size:15px;font-weight:600;flex:1;">민수</span>
              <div style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background:var(--element-wood);"></span><span style="font-size:22px;font-weight:300;">82</span></div>
            </div>
          </div>

          <!-- 방향·장소 칩 -->
          <div style="display:flex;flex-direction:column;gap:11px;">
            <div style="font-size:14px;color:var(--color-text-muted);padding-left:2px;">오늘 좋은 방향과 장소</div>
            <div style="display:flex;flex-wrap:wrap;gap:9px;">
              <span style="background:var(--color-surface-alt);border:1px solid var(--color-border);border-radius:999px;padding:9px 15px;font-size:14px;">동쪽</span>
              <span style="background:var(--color-surface-alt);border:1px solid var(--color-border);border-radius:999px;padding:9px 15px;font-size:14px;">남향 창가</span>
              <span style="background:var(--color-surface-alt);border:1px solid var(--color-border);border-radius:999px;padding:9px 15px;font-size:14px;">조용한 카페</span>
              <span style="background:var(--color-surface-alt);border:1px solid var(--color-border);border-radius:999px;padding:9px 15px;font-size:14px;">오후 2–4시</span>
            </div>
          </div>

          <!-- 가지면 좋을 생각 -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;align-items:flex-start;gap:16px;">
            <span style="position:relative;width:48px;height:48px;flex:none;display:inline-block;">
              <span style="position:absolute;left:4px;top:2px;width:38px;height:30px;border-radius:16px;background:var(--situation-bored);"></span>
              <span style="position:absolute;left:8px;top:34px;width:9px;height:9px;border-radius:50%;background:var(--situation-bored);"></span>
              <span style="position:absolute;left:4px;top:42px;width:5px;height:5px;border-radius:50%;background:var(--situation-bored);"></span>
              <span style="position:absolute;left:15px;top:9px;width:3px;height:12px;background:var(--element-earth);border-radius:2px;"></span>
              <span style="position:absolute;left:15px;top:19px;width:10px;height:3px;background:var(--element-earth);border-radius:2px;transform:rotate(20deg);"></span>
              <span style="position:absolute;left:26px;top:11px;width:6px;height:6px;background:var(--mascot-moon-body);border-radius:2px;transform:rotate(45deg);"></span>
            </span>
            <div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">가지면 좋을 생각</div><div style="font-size:14px;color:var(--color-text-muted);line-height:1.6;">마음이 무거우면 몸을 먼저 움직여 보세요. 작은 산책 한 번이 생각보다 많은 걸 바꿉니다.</div></div>
          </div>

          <!-- 오늘의 럭키 -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:15px;font-weight:600;padding-left:2px;">오늘의 럭키</div>
            <div style="display:flex;gap:10px;">
              <div style="flex:1;background:var(--situation-date);border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:2px;top:5px;width:24px;height:24px;border-radius:50%;background:var(--illus-rose-body);"></span><span style="position:absolute;left:16px;top:9px;width:20px;height:20px;border-radius:50%;background:var(--illus-rose-light);"></span><span style="position:absolute;left:8px;top:10px;width:6px;height:5px;border-radius:50%;background:var(--color-bg);opacity:.8;"></span></span>
                <div style="font-size:11px;color:var(--illus-rose-label);">행운의 색</div>
                <div style="font-size:15px;font-weight:600;">로즈</div>
              </div>
              <div style="flex:1;background:var(--situation-bored);border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:6px;top:0;width:28px;height:28px;border-radius:9px;background:var(--color-surface);border:1.5px solid var(--illus-number-frame);"></span><span style="position:absolute;left:16px;top:6px;width:4px;height:16px;background:var(--illus-number-mark);border-radius:2px;"></span><span style="position:absolute;left:11px;top:9px;width:14px;height:4px;background:var(--illus-number-mark);border-radius:2px;"></span><span style="position:absolute;left:11px;top:9px;width:14px;height:4px;background:var(--illus-number-mark);border-radius:2px;transform:rotate(90deg);transform-origin:center;"></span></span>
                <div style="font-size:11px;color:var(--illus-number-label);">행운의 숫자</div>
                <div style="font-size:15px;font-weight:600;">18</div>
              </div>
              <div style="flex:1;background:var(--situation-party);border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:2px;top:20px;width:36px;height:9px;border-radius:50%;background:var(--illus-curry-plate);"></span><span style="position:absolute;left:8px;top:8px;width:24px;height:16px;border-radius:14px 14px 4px 4px;background:var(--illus-curry-body);"></span><span style="position:absolute;left:18px;top:2px;width:2px;height:6px;background:var(--illus-curry-steam);border-radius:2px;"></span><span style="position:absolute;left:24px;top:3px;width:2px;height:5px;background:var(--illus-curry-steam);border-radius:2px;"></span></span>
                <div style="font-size:11px;color:var(--color-accent-warm);">행운의 메뉴</div>
                <div style="font-size:15px;font-weight:600;">카레</div>
              </div>
            </div>
          </div>

          <!-- 행동 카드 -->
          <div style="background:var(--situation-bored);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:12px;color:var(--color-text-muted);font-weight:600;">오늘의 행동</div>
            <div style="font-size:16px;line-height:1.55;">오후에, 저장한 사람에게 안부 한 줄 어때요?</div>
            <button style="align-self:flex-start;border:none;background:var(--color-primary);color:#fff;font-size:14px;font-weight:600;padding:11px 20px;border-radius:999px;cursor:pointer;">한 문장 복사</button>
          </div>

          <!-- REQ-7: 오늘의 다른 흐름 더 보기 fold (오늘 결과 공유 앞 · 오행 도넛/만나면 좋을 사람 등 상단 요약은 그대로 두고 이 fold만 접힘) · 회사(3b)엔 넣지 않음(카테고리 포커스) -->
          <div style="border:1px dashed var(--illus-number-frame);border-radius:22px;padding:8px;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:2px 4px;"><span style="font-size:11px;color:var(--illus-number-label);font-weight:600;">REQ-7 · 기본 접힘</span></div>

            <!-- fold 헤더 (탭 시 아래 콘텐츠 펼침 · 여기선 펼친 상태로 시안 제시) -->
            <button style="width:100%;box-sizing:border-box;background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:15px 18px;display:flex;align-items:center;gap:12px;cursor:pointer;">
              <span style="position:relative;width:22px;height:22px;flex:none;display:inline-block;"><span style="position:absolute;inset:0;border-radius:50%;background:var(--situation-bored);"></span><span style="position:absolute;left:7px;top:6px;width:3px;height:3px;border-radius:50%;background:var(--illus-number-label);"></span><span style="position:absolute;left:12px;top:6px;width:3px;height:3px;border-radius:50%;background:var(--illus-number-label);"></span><span style="position:absolute;left:11px;top:10px;width:5px;height:6px;background:var(--element-earth);border-radius:0 0 3px 3px;"></span></span>
              <span style="font-size:15px;font-weight:600;color:var(--color-text);flex:1;text-align:left;">오늘의 나, 더 자세히</span>
              <span style="font-size:12px;color:var(--color-text-faint);">사주 · 수비학 · 별자리 · 타로</span>
              <span style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:6px solid var(--color-text-faint);"></span>
            </button>

            <!-- 펼침 콘텐츠 -->
            <div style="display:flex;flex-direction:column;gap:16px;padding:2px;">

              <!-- 상세 사주 오행 -->
              <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:16px;">
                <div style="display:flex;align-items:center;justify-content:space-between;">
                  <div style="font-size:15px;font-weight:600;">상세 사주 오행</div>
                  <span style="font-size:12px;color:var(--color-text-faint);">일주 기준</span>
                </div>
                <!-- 생시 인라인 입력 (커서 바 없음 · 톤 테두리로만 활성 표시) -->
                <div>
                  <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">태어난 시 <span style="color:var(--color-text-faint);">(선택)</span></div>
                  <div style="font-size:12.5px;color:var(--color-text-faint);line-height:1.55;margin-bottom:8px;">태어난 시를 알면 4주 사주가 완성돼요</div>
                  <div style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:16px;padding:13px 18px;display:flex;align-items:baseline;gap:6px;"><span style="font-size:22px;font-weight:300;letter-spacing:0.02em;color:var(--color-text-disabled);">--:--</span><span style="font-size:13px;color:var(--color-text-faint);margin-left:auto;">모름</span></div>
                </div>
                <!-- 오행 분포 칩 (3주 → 4주 비교) -->
                <div style="display:flex;flex-direction:column;gap:10px;">
                  <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--color-text-faint);"><span style="width:8px;height:8px;border-radius:2px;background:var(--mascot-moon-body);"></span>지금(3주)<span style="width:14px;"></span><span style="width:8px;height:8px;border-radius:2px;background:var(--illus-number-label);"></span>생시 넣으면(4주)</div>
                  <div style="display:flex;gap:8px;">
                    <div style="flex:1;background:var(--color-surface-sunken);border-radius:14px;padding:12px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:5px;"><span style="font-size:15px;font-weight:600;color:var(--element-wood);">목</span><span style="font-size:13px;color:var(--color-text-muted);">2</span><span style="font-size:11px;color:var(--color-text-faint);">강</span></div>
                    <div style="flex:1;background:var(--color-surface-sunken);border-radius:14px;padding:12px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:5px;"><span style="font-size:15px;font-weight:600;color:#C87F6A;">화</span><span style="font-size:13px;color:var(--color-text-muted);">1</span><span style="font-size:11px;color:var(--color-text-faint);">보통</span></div>
                    <div style="flex:1;background:var(--situation-bored);border-radius:14px;padding:12px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:5px;"><span style="font-size:15px;font-weight:600;color:var(--element-earth);">토</span><span style="font-size:13px;color:var(--color-text-muted);">3</span><span style="font-size:11px;color:var(--illus-number-label);font-weight:600;">가장 강</span></div>
                    <div style="flex:1;background:var(--color-surface-sunken);border-radius:14px;padding:12px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:5px;"><span style="font-size:15px;font-weight:600;color:#9AA3BD;">금</span><span style="font-size:13px;color:var(--color-text-muted);">1</span><span style="font-size:11px;color:var(--color-text-faint);">약</span></div>
                    <div style="flex:1;background:var(--color-surface-sunken);border-radius:14px;padding:12px 6px 10px;display:flex;flex-direction:column;align-items:center;gap:5px;"><span style="font-size:15px;font-weight:600;color:#5F8FA6;">수</span><span style="font-size:13px;color:var(--color-text-muted);">1</span><span style="font-size:11px;color:var(--color-text-faint);">약</span></div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--color-text-faint);line-height:1.55;"><span>채우면 좋은 기운</span><span style="font-size:13px;font-weight:600;color:#9AA3BD;">금</span><span style="font-size:13px;font-weight:600;color:#5F8FA6;">수</span></div>
                <div style="background:var(--color-surface-alt);border-radius:14px;padding:13px 15px;font-size:13.5px;color:var(--color-text-muted);line-height:1.6;"><b style="color:var(--color-text);">토 기운이 강한 하루</b> — 안정감·마무리에 좋아요. 금·수가 약해 새 시작보단 <b style="color:var(--color-text);">있던 걸 다지는</b> 쪽이 순합니다.</div>
              </div>

              <!-- 수비학 · 별자리 (2열) -->
              <div style="display:flex;gap:10px;">
                <div style="flex:1;background:var(--situation-bored);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:8px;">
                  <div style="font-size:12px;color:var(--illus-number-label);font-weight:600;">수비학 · 오늘의 개인일</div>
                  <div style="display:flex;align-items:baseline;gap:8px;"><span style="font-size:34px;font-weight:300;color:var(--mascot-moon-ink);line-height:1;">7</span><span style="font-size:13px;color:#8B84A8;">혼자 생각하는 날</span></div>
                  <div style="font-size:12.5px;color:var(--color-text-muted);line-height:1.55;">혼자 정리하는 시간이 답을 줘요</div>
                </div>
                <div style="flex:1;background:var(--color-surface-sunken);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:8px;">
                  <div style="font-size:12px;color:var(--color-accent-warm);font-weight:600;">별자리 · 게자리</div>
                  <div style="display:flex;align-items:center;gap:8px;"><span style="position:relative;width:26px;height:26px;flex:none;display:inline-block;"><span style="position:absolute;left:3px;top:5px;width:16px;height:16px;border:2px solid var(--element-earth);border-radius:50%;border-right-color:transparent;transform:rotate(-30deg);"></span><span style="position:absolute;left:12px;top:5px;width:11px;height:11px;border:2px solid var(--element-metal);border-radius:50%;border-left-color:transparent;"></span></span><span style="font-size:14px;font-weight:600;color:var(--home-hero-desc);">달이 힘을 줘요</span></div>
                  <div style="font-size:12.5px;color:var(--color-text-muted);line-height:1.55;">감정이 예민해도 직관은 선명한 날</div>
                </div>
              </div>

              <!-- 타로 -->
              <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;display:flex;align-items:center;gap:16px;">
                <div style="width:66px;height:96px;flex:none;border-radius:12px;background:linear-gradient(#2E2A4A,#4A4470);border:1.5px solid var(--illus-number-frame);position:relative;display:flex;align-items:center;justify-content:center;">
                  <span style="position:absolute;left:6px;top:6px;right:6px;bottom:6px;border:1px solid rgba(201,161,75,0.5);border-radius:8px;"></span>
                  <span style="position:relative;width:26px;height:26px;display:inline-block;"><span style="position:absolute;left:11px;top:0;width:4px;height:26px;background:var(--element-metal);border-radius:2px;"></span><span style="position:absolute;left:0;top:11px;width:26px;height:4px;background:var(--element-metal);border-radius:2px;"></span><span style="position:absolute;left:5px;top:5px;width:16px;height:16px;background:var(--element-metal);border-radius:50%;transform:rotate(45deg);opacity:.4;"></span></span>
                </div>
                <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
                  <div style="font-size:12px;color:var(--illus-number-label);font-weight:600;">오늘의 타로</div>
                  <div style="font-size:17px;font-weight:600;">별 (The Star)</div>
                  <div style="font-size:13px;color:var(--color-text-muted);line-height:1.55;">희망 · 회복 · 조용한 확신. 서두르지 않아도 흐름은 당신 편이에요.</div>
                  <div style="display:flex;gap:6px;margin-top:2px;"><span style="background:var(--situation-bored);color:var(--illus-number-label);font-size:12px;padding:5px 11px;border-radius:999px;">희망</span><span style="background:var(--color-surface-sunken);color:var(--color-accent-warm);font-size:12px;padding:5px 11px;border-radius:999px;">회복</span></div>
                </div>
              </div>

              <div style="font-size:11.5px;color:var(--color-text-faint);text-align:center;line-height:1.5;">사주 오행·수비학·별자리·타로는 카테고리 고유가 아닌 범용 운세 → 오늘(1d)에만 배치 · 회사/친구 결과엔 노출 안 함</div>
            </div>
          </div>

          <button style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">오늘 결과 공유하기</button>
        </div>
      </div>`;
}
