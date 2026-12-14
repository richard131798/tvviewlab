export interface UxFrictionOptions {
  nudgeTitle?: string;
  nudgeBody?: string;
  ctaSelector?: string;
}

declare global {
  interface Window {
    __uxMonInit?: boolean;
    __isAdm?: boolean;
  }
}

const st = (k: string, v?: string, l?: number): string => {
  try {
    const s = l ? localStorage : sessionStorage;
    return v ? (s.setItem(k, v), v) : s.getItem(k) || '';
  } catch {
    return '';
  }
};

export function initUxFriction(opts?: UxFrictionOptions): void {
  if (typeof document === 'undefined') return;
  const w = window;
  const d = document;
  const loc = location;
  if (w.__uxMonInit) return;
  w.__uxMonInit = true;

  const paid = () => {
    if (loc.search.includes('paid=1') || st('_unlocked', '', 1) === '1') return true;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (/(?:^|_)(?:unlocked|pro_unlocked)$/i.test(k) && localStorage.getItem(k) === '1') return true;
      }
    } catch {}
    return false;
  };
  if (
    loc.pathname.startsWith('/admin') ||
    d.documentElement.dataset.pageType === '404' ||
    w.__isAdm ||
    /[?&](embed|qa)=1(&|$)/.test(loc.search) ||
    paid()
  ) {
    return;
  }

  // Eliminate $dead_click on native date/time inputs by invoking showPicker() on full-field click
  d.addEventListener('click', (e) => {
    const t = e.target;
    if (t instanceof HTMLInputElement && !t.disabled && /^(date|time|datetime-local|month|week)$/.test(t.type)) {
      if (typeof (t as any).showPicker === 'function') {
        try { (t as any).showPicker(); } catch {}
      }
    }
  });

  const exitSel = opts?.ctaSelector || '#btn-checkout-link,[data-checkout-cta]';
  const ctaSel = opts?.ctaSelector || `${exitSel},a[href^="/api/go?to=checkout"]`;
  const NSEL = '[data-nudge]';
  const CTRL = 'input,select,textarea,button';

  const on = (evs: string, fn: EventListener) =>
    evs.split(' ').map((ev) => d.addEventListener(ev, fn, true));
  const cl = (e: Element | null, s: string) => (e ? e.closest(s) : null);
  const qs = (s: string) => d.querySelector<HTMLElement>(s);
  const elOf = (e: Event): Element | null => (e.target instanceof Element ? e.target : null);
  const now = Date.now;
  const clr = clearTimeout;

  let cnt = +st('_ux_cnt') || 0;
  let shown = st('_ux_shown') === '1' ? 1 : 0;
  let clicked = 0;
  let used = 0;
  let fRage = 0;
  let fHes = 0;
  let fExit = 0;
  let timer = 0;
  const t0 = now();

  const hitCta = () => {
    clicked = 1;
    clr(timer);
  };

  const send = (meta: string): void => {
    if (paid() || cnt >= 2) return;
    st('_ux_cnt', String(++cnt));
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ type: 'ux_friction', path: loc.pathname, meta: meta.slice(0, 120) }),
    }).catch(() => {});
  };

  const showNudge = (): void => {
    if (shown || paid()) return;
    shown = 1;
    st('_ux_shown', '1');

    const card = d.createElement('div');
    card.dataset.nudge = '1';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');
    card.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:60;max-width:320px;background:#111;color:#fff;border-radius:8px;padding:12px;box-shadow:0 8px 24px #0005;font:12px/1.4 sans-serif';
    card.innerHTML =
      '<button type=button aria-label=Dismiss style="float:right;background:0;border:0;color:#fff;cursor:pointer">×</button>' +
      '<b></b>' +
      '<p style="margin:4px 0 8px"></p>' +
      '<button type=button style="background:#fff;color:#111;border:0;border-radius:4px;padding:6px 10px;font:700 12px sans-serif;cursor:pointer">Unlock →</button>';

    const [xBtn, titleEl, bodyEl, goBtn] = card.children as unknown as [
      HTMLButtonElement,
      HTMLElement,
      HTMLElement,
      HTMLButtonElement,
    ];
    titleEl.textContent = opts?.nudgeTitle || 'Ready to unlock?';
    bodyEl.textContent = opts?.nudgeBody || 'One-time fee · Instant PDF · 30-day guarantee';

    xBtn.onclick = () => card.remove();
    goBtn.onclick = () => {
      send('nudge_click');
      card.remove();
      const ctas = Array.from(d.querySelectorAll<HTMLElement>(ctaSel));
      const vis = ctas.find((el) => el.offsetParent !== null);
      if (vis) {
        vis.scrollIntoView({ behavior: 'smooth', block: 'center' });
        vis.focus?.();
        const o = vis.style.outline;
        vis.style.outline = '3px solid #f97316';
        setTimeout(() => (vis.style.outline = o), 1800);
        return;
      }
      const opener = qs('[data-open-paywall],#btn-unlock-pro,#btn-open-paywall,#btn-download-pro');
      if (opener && opener.offsetParent !== null) {
        opener.scrollIntoView({ behavior: 'smooth', block: 'center' });
        opener.click();
      }
    };

    d.body.appendChild(card);
  };

  on('input change', (e) => {
    const el = elOf(e);
    if (!cl(el, NSEL) && cl(el, CTRL)) used = 1;
  });

  // 1. Rage click (>=3 clicks within 750ms & <=42px)
  let clicks: Array<[number, number, number]> = [];
  on('pointerdown', (e) => {
    const pe = e as PointerEvent;
    if (pe.pointerType === 'mouse' && pe.button) return;
    const el = elOf(e);
    if (!el || cl(el, NSEL)) return;
    if (cl(el, CTRL)) used = 1;
    if (cl(el, ctaSel)) return hitCta();
    if (fRage) return;

    const tag = el.tagName;
    if (
      !cl(el, ':disabled,[aria-disabled=true]') &&
      (/TEXTAREA|SELECT/.test(tag) ||
        (el as HTMLElement).isContentEditable ||
        (tag === 'INPUT' && !/button|submit|checkbox|radio/i.test((el as HTMLInputElement).type)) ||
        (!cl(el, '[data-locked],[data-preview],[class*=lock],[class*=preview]') && !!cl(el, 'a[href]')))
    ) {
      clicks = [];
      return;
    }

    const t = now();
    const x = pe.clientX;
    const y = pe.clientY;
    clicks = clicks.filter((c) => t - c[0] <= 750);
    clicks.push([t, x, y]);
    if (clicks.filter((c) => (c[1] - x) ** 2 + (c[2] - y) ** 2 <= 1764).length >= 3) {
      clicks = [];
      fRage = 1;
      send(`rage_click:${(el.id ? `#${el.id}` : tag.toLowerCase()).slice(0, 48)}`);
    }
  });

  // 2. CTA hesitation (>=2 hovers/focuses >=1200ms apart OR >=3500ms linger)
  let active: Element | null = null;
  let hovers = 0;
  let lastHover = 0;

  const fireHes = () => {
    if (fHes || clicked) return;
    fHes = 1;
    clr(timer);
    send('cta_hesitation');
    showNudge();
  };

  on('pointerover focusin', (e) => {
    if (fHes || clicked) return;
    const cta = cl(elOf(e), ctaSel);
    if (!cta || cta === active || cl(cta, NSEL)) return;
    active = cta;
    const t = now();
    if (!hovers || t - lastHover >= 1200) {
      hovers++;
      lastHover = t;
      if (hovers >= 2) return fireHes();
    }
    clr(timer);
    timer = w.setTimeout(() => active && !clicked && fireHes(), 3500);
  });

  on('pointerout focusout', (e) => {
    const rel = (e as MouseEvent | FocusEvent).relatedTarget as Element | null;
    if (!active || (rel && active.contains(rel))) return;
    active = null;
    clr(timer);
    timer = 0;
  });

  on('click', (e) => {
    if (cl(elOf(e), ctaSel)) hitCta();
  });

  // 3. Desktop exit intent (top mouseleave after >=12s + interaction + CTA present)
  if (matchMedia('(pointer:fine)').matches) {
    d.documentElement.addEventListener('mouseleave', (e: MouseEvent) => {
      if (fExit || clicked || e.clientY > 8 || e.relatedTarget) return;
      if (now() - t0 < 12000 || !used || !qs(exitSel)) return;
      fExit = 1;
      send('exit_intent');
      showNudge();
    });
  }
}
