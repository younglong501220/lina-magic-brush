// 手機直向時顯示「請橫放」提示；轉成橫向自動消失，也可以按「仍要直向遊玩」關掉。
// 只在觸控裝置上出現，電腦版不受影響。
const KEY = 'rotateHintDismissed';
const mq = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(orientation: portrait) and (pointer: coarse)')
  : null;

function dismissed(): boolean {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

if (mq && typeof document !== 'undefined') {
  const el = document.createElement('div');
  el.id = 'rotate-hint';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `
    <div class="rh-card">
      <svg class="rh-icon" viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
        <rect x="20" y="8" width="24" height="44" rx="4" fill="none" stroke="currentColor" stroke-width="3"/>
        <circle cx="32" cy="46" r="2" fill="currentColor"/>
        <path d="M50 30a18 18 0 0 1-8 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        <path d="M44 50l-3-3 4-1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <p class="rh-title">請將手機橫放</p>
      <p class="rh-sub">橫向畫面更大、操作更順手</p>
      <button type="button" class="rh-btn">仍要直向遊玩</button>
    </div>`;
  const style = document.createElement('style');
  style.textContent = `
    #rotate-hint{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;
      background:rgba(8,10,18,.88);color:#fff;font-family:system-ui,-apple-system,"Noto Sans TC",sans-serif;
      -webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);padding:24px;text-align:center}
    #rotate-hint.show{display:flex}
    #rotate-hint .rh-card{max-width:280px}
    #rotate-hint .rh-icon{animation:rh-turn 2.4s ease-in-out infinite;transform-origin:50% 50%;margin:0 auto 12px;display:block}
    #rotate-hint .rh-title{font-size:20px;font-weight:700;margin:0 0 6px}
    #rotate-hint .rh-sub{font-size:14px;opacity:.8;margin:0 0 20px}
    #rotate-hint .rh-btn{min-height:44px;padding:0 20px;border-radius:22px;border:1px solid rgba(255,255,255,.5);
      background:transparent;color:#fff;font-size:15px}
    @keyframes rh-turn{0%,20%{transform:rotate(0)}50%,70%{transform:rotate(-90deg)}100%{transform:rotate(0)}}
    @media (prefers-reduced-motion: reduce){#rotate-hint .rh-icon{animation:none}}`;
  const update = () => el.classList.toggle('show', mq.matches && !dismissed());
  el.querySelector('button')!.addEventListener('click', () => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
    update();
  });
  const mount = () => { document.head.appendChild(style); document.body.appendChild(el); update(); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  if (mq.addEventListener) mq.addEventListener('change', update); else mq.addListener(update);
}

export {};
