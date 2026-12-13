// 手機橫放時把遊戲畫面縮放成剛好一屏：
//   data-lf="frame"    遊戲畫面（會依螢幕高度縮小寬度，維持比例並置中）
//   data-lf="keep"     需要和遊戲畫面一起留在螢幕上的列（例如分數列），高度會先扣掉
//   data-lf="controls" 觸控按鈕列：橫放時改成浮在畫面底部左右兩側
//   data-lf="hide"     橫放時隱藏（例如說明文字）
//   data-lf="static"   原本黏在頂端的標題列，橫放時取消黏附，避免蓋住遊戲
// 只在觸控裝置、橫向、而且螢幕高度不到 600px 時生效；電腦版與直向不受影響。
const MQ = '(orientation: landscape) and (pointer: coarse) and (max-height: 600px)';
const CSS = `
html.lf-on [data-lf="controls"]{display:flex!important;position:fixed!important;left:max(8px,env(safe-area-inset-left));
  right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));top:auto!important;z-index:60;
  width:auto!important;max-width:none!important;margin:0!important;padding:0!important;background:transparent!important;
  border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;
  justify-content:space-between!important;align-items:flex-end!important;pointer-events:none}
html.lf-on [data-lf="controls"] *{pointer-events:auto}
html.lf-on [data-lf="controls"] > *{margin-left:0!important;margin-right:0!important;opacity:.85;background:transparent!important;border-color:transparent!important;box-shadow:none!important}
html.lf-on [data-lf="controls"] > *:only-child{width:100%;justify-content:space-between}
html.lf-on [data-lf="hide"]{display:none!important}
html.lf-on [data-lf="static"]{position:static!important}
`;

function visible(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}


// 祖先元素若有 transform／filter／backdrop-filter，position:fixed 會改以它為基準，
// 觸控按鈕就不會貼在螢幕底部；橫放時暫時拿掉這些效果，轉回直向再還原。
const CONTAINING = ['transform', 'filter', 'backdropFilter', 'webkitBackdropFilter', 'perspective'] as const;
function releaseAncestors(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const cs = getComputedStyle(p) as unknown as Record<string, string>;
    const hit = CONTAINING.filter((k) => cs[k] && cs[k] !== 'none');
    const contain = cs.contain || '';
    if (!hit.length && !/paint|layout|strict|content/.test(contain)) continue;
    p.dataset.lfReleased = '1';
    const st = p.style as unknown as Record<string, string>;
    hit.forEach((k) => { st[k] = 'none'; });
    if (/paint|layout|strict|content/.test(contain)) p.style.contain = 'none';
  }
}
function restoreAncestors() {
  document.querySelectorAll<HTMLElement>('[data-lf-released]').forEach((p) => {
    const st = p.style as unknown as Record<string, string>;
    CONTAINING.forEach((k) => { st[k] = ''; });
    p.style.contain = '';
    delete p.dataset.lfReleased;
  });
}

if (typeof window !== 'undefined' && window.matchMedia) {
  const mq = window.matchMedia(MQ);
  const style = document.createElement('style');
  style.textContent = CSS;
  let lastFrame: Element | null = null;
  let wantScroll = true;
  let busy = false;

  const fit = () => {
    busy = true;
    const root = document.documentElement;
    const frames = Array.from(document.querySelectorAll<HTMLElement>('[data-lf="frame"]'));
    if (!mq.matches) {
      root.classList.remove('lf-on');
      restoreAncestors();
      frames.forEach((f) => { f.style.maxWidth = ''; f.style.marginLeft = ''; f.style.marginRight = ''; });
      wantScroll = true;
      busy = false;
      return;
    }
    root.classList.add('lf-on');
    document.querySelectorAll<HTMLElement>('[data-lf="controls"]').forEach(releaseAncestors);
    const frame = frames.find(visible);
    if (!frame) { busy = false; return; }
    if (frame !== lastFrame) { lastFrame = frame; wantScroll = true; }
    const keep = Array.from(document.querySelectorAll<HTMLElement>('[data-lf="keep"]')).filter(visible);
    frame.style.marginLeft = 'auto';
    frame.style.marginRight = 'auto';
    frame.style.maxWidth = '';
    // 預留給 keep 列與中間間距的高度 = （keep＋畫面）整段高度 − 畫面本身高度
    const span = (els: Element[]) => {
      const rs = els.map((e) => e.getBoundingClientRect());
      return Math.max(...rs.map((r) => r.bottom)) - Math.min(...rs.map((r) => r.top));
    };
    const overhead = keep.length ? span([frame, ...keep]) - frame.getBoundingClientRect().height : 0;
    const avail = window.innerHeight - overhead - 6;
    for (let i = 0; i < 4; i++) {
      const r = frame.getBoundingClientRect();
      if (r.height <= avail + 1) break;
      const prev = frame.style.maxWidth;
      frame.style.maxWidth = `${Math.max(200, Math.floor(r.width * (avail / r.height)))}px`;
      // 高度不隨寬度縮小的版面就不硬縮，以免畫面變形或過小
      if (frame.getBoundingClientRect().height >= r.height - 1) { frame.style.maxWidth = prev; break; }
    }
    if (wantScroll) {
      wantScroll = false;
      const tops = [frame, ...keep].map((e) => e.getBoundingClientRect().top);
      const bottoms = [frame, ...keep].map((e) => e.getBoundingClientRect().bottom);
      const top = Math.min(...tops), bottom = Math.max(...bottoms);
      const extra = Math.max(0, (window.innerHeight - (bottom - top)) / 2);
      window.scrollTo(0, Math.max(0, window.scrollY + top - extra));
    }
    busy = false;
  };

  let raf = 0;
  let timer = 0;
  const schedule = () => { if (!busy && !raf) raf = requestAnimationFrame(() => { raf = 0; fit(); }); };
  // 畫面內容（分數等）每幀都可能變動，DOM 變動最多每 0.3 秒檢查一次，避免每幀重新量測
  const scheduleLater = () => { if (busy || timer) return; timer = window.setTimeout(() => { timer = 0; schedule(); }, 300); };
  const start = () => {
    document.head.appendChild(style);
    fit();
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', () => { wantScroll = true; setTimeout(schedule, 150); });
    new MutationObserver(scheduleLater).observe(document.body, { childList: true, subtree: true });
    setTimeout(schedule, 400);
  };
  if (mq.addEventListener) mq.addEventListener('change', () => { wantScroll = true; schedule(); });
  else mq.addListener(() => { wantScroll = true; schedule(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}

export {};
