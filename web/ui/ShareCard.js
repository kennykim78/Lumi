/**
 * ShareCard — 공유 카드(S5). 세로 9:16·변형 금지 구조(design.md §5 S3).
 * capture.renderShareCard 가 그린 canvas 를 9:16 프레임에 담고, 아래에 공유/저장 CTA.
 * 불변 #2: 노출 문자열 전부 t() 값 주입(하드코딩 0). 색은 tokens.css(capture 내부).
 *
 * @param {object} opts
 * @param {HTMLCanvasElement} [opts.canvas]  capture.renderShareCard 결과(9:16 이미지)
 * @param {string} opts.title  t() 라벨(aria-label)
 * @param {string} opts.cta    t('share.cta') — "우리도 해보기"(공유 버튼)
 * @param {string} [opts.download]  t('share.download') — 이미지 저장 버튼
 * @param {string} [opts.placeholder]  canvas 미준비 시 안내(t())
 * @param {() => void} [opts.onShare]  공유(navigator.share / 다운로드) 진입
 * @param {() => void} [opts.onDownload]  이미지 저장 진입(폴백)
 * @returns {HTMLElement}
 */
export function ShareCard({
  canvas,
  title,
  cta,
  download = '',
  placeholder = '',
  onShare,
  onDownload,
}) {
  const el = document.createElement('section');
  el.className = 'share-card';
  el.setAttribute('aria-label', title);

  // 9:16 고정 프레임(변형 금지). capture canvas 를 그대로 넣는다.
  const frame = document.createElement('div');
  frame.className = 'share-card__frame card';
  if (canvas) {
    canvas.className = 'share-card__canvas';
    frame.appendChild(canvas);
  } else {
    const ph = document.createElement('p');
    ph.className = 't-body t-muted';
    ph.textContent = placeholder;
    frame.appendChild(ph);
  }
  el.appendChild(frame);

  if (canvas) {
    const actions = document.createElement('div');
    actions.className = 'stack--tight stack';

    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'btn btn--primary btn--block tap';
    shareBtn.textContent = cta;
    if (typeof onShare === 'function') shareBtn.addEventListener('click', onShare);
    actions.appendChild(shareBtn);

    if (download && typeof onDownload === 'function') {
      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'btn btn--ghost btn--block tap';
      dlBtn.textContent = download;
      dlBtn.addEventListener('click', onDownload);
      actions.appendChild(dlBtn);
    }
    el.appendChild(actions);
  }

  return el;
}
