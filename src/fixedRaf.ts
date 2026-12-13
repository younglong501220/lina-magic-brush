/**
 * 60Hz 固定節拍（frame pacing）
 *
 * 許多遊戲迴圈每一幀固定移動一段距離，在 120Hz / 144Hz 螢幕上會變成 2 倍以上的速度。
 * 這個檔案在程式啟動時包裝 requestAnimationFrame，讓遊戲迴圈平均每秒只執行 60 次，
 * 不論螢幕更新率多少，遊戲速度都和 60Hz 螢幕一致；遊戲本身的程式不需要修改。
 * 已經使用 delta time 的程式不受影響（只是最多 60fps）。
 */
const STEP = 1000 / 60;
const w = typeof window !== 'undefined' ? (window as Window & { __fixedRaf60?: boolean }) : undefined;

if (w && !w.__fixedRaf60 && typeof w.requestAnimationFrame === 'function') {
  w.__fixedRaf60 = true;
  const nativeRaf = w.requestAnimationFrame.bind(w);
  let pending = new Map<number, FrameRequestCallback>();
  let nextId = 1;
  let scheduled = false;
  let acc = 0;
  let last = -1;

  const schedule = () => {
    if (!scheduled) {
      scheduled = true;
      nativeRaf(tick);
    }
  };

  function tick(t: number) {
    scheduled = false;
    if (last < 0) last = t - STEP;
    acc = Math.min(acc + (t - last), STEP * 3);
    last = t;
    // 容許 10% 誤差，避免 60Hz 螢幕因計時抖動而掉幀
    if (acc < STEP * 0.9) {
      if (pending.size) schedule();
      return;
    }
    acc = Math.max(0, acc - STEP);
    const run = pending;
    pending = new Map();
    run.forEach((cb) => {
      try {
        cb(t);
      } catch (e) {
        setTimeout(() => {
          throw e;
        });
      }
    });
    if (pending.size) schedule();
  }

  w.requestAnimationFrame = (cb: FrameRequestCallback): number => {
    const id = nextId++;
    pending.set(id, cb);
    schedule();
    return id;
  };
  w.cancelAnimationFrame = (id: number): void => {
    pending.delete(id);
  };
}

export {};
