/* Daniel Clarin: page behaviour and motion.
   No dependencies. Every moving part checks prefers-reduced-motion first. */
(() => {
  'use strict';

  const root = document.documentElement;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = motionQuery.matches;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  /* ---------- footer year ---------- */
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- mobile nav ---------- */
  const header = document.querySelector('[data-header]');
  const toggle = document.querySelector('[data-nav-toggle]');
  const setNav = (open) => {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
  };
  if (header && toggle) {
    toggle.addEventListener('click', () => setNav(!header.classList.contains('nav-open')));
    header.querySelectorAll('.site-nav a').forEach((a) => a.addEventListener('click', () => setNav(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('nav-open')) {
        setNav(false);
        toggle.focus();
      }
    });
  }

  /* ---------- active nav link ---------- */
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const navTargets = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && navTargets.length) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navTargets.forEach((t) => navObserver.observe(t));
  }

  /* ---------- scroll reveal ---------- */
  const reveals = [...document.querySelectorAll('.reveal')];
  // stagger siblings in grids so cards cascade in
  document.querySelectorAll('.lane-grid').forEach((group) => {
    [...group.querySelectorAll(':scope > .reveal')].forEach((el, i) => el.style.setProperty('--d', `${(i % 4) * 90}ms`));
  });
  if (!reduceMotion && 'IntersectionObserver' in window) {
    // replays every visit: shown once ~8% is on screen, hidden again only after it has fully left
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.06) entry.target.classList.add('is-in');
        else if (!entry.isIntersecting) entry.target.classList.remove('is-in');
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: [0, 0.08] });
    reveals.forEach((el) => revealObserver.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- manifesto: split into words that light up on scroll ---------- */
  const manifesto = document.querySelector('[data-manifesto]');
  let manifestoWords = [];
  if (manifesto) {
    const walker = document.createTreeWalker(manifesto, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(' '));
        } else {
          const span = document.createElement('span');
          span.className = 'mw';
          span.textContent = part;
          frag.appendChild(span);
        }
      });
      node.replaceWith(frag);
    });
    manifestoWords = [...manifesto.querySelectorAll('.mw')];
    if (reduceMotion) manifestoWords.forEach((w) => w.classList.add('is-lit'));
  }

  /* ---------- scroll-linked effects (one rAF-throttled handler) ---------- */
  const progressBar = document.querySelector('.progress span');
  const timeline = document.querySelector('[data-timeline]');
  let ticking = false;

  const onScroll = () => {
    ticking = false;
    const vh = window.innerHeight;
    const max = root.scrollHeight - vh;
    const y = window.scrollY;

    if (progressBar) progressBar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    if (header) header.classList.toggle('is-scrolled', y > 8);

    if (manifestoWords.length && !reduceMotion) {
      const r = manifesto.getBoundingClientRect();
      const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3), 0, 1);
      const lit = Math.round(p * manifestoWords.length);
      manifestoWords.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
    }

    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const p = reduceMotion ? 1 : clamp((vh * 0.75 - r.top) / r.height, 0, 1);
      timeline.style.setProperty('--p', p.toFixed(3));
    }
  };
  const requestScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  };
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  onScroll();

  /* ---------- cursor spotlight on cards ---------- */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer) {
    document.querySelectorAll('.spot').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--sx', `${e.clientX - r.left}px`);
        card.style.setProperty('--sy', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        btn.style.setProperty('--mx', `${(dx * 6).toFixed(1)}px`);
        btn.style.setProperty('--my', `${(dy * 4).toFixed(1)}px`);
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      });
    });
  }

  /* ---------- copy email ---------- */
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const label = btn.querySelector('[data-copy-label]');
    const original = label ? label.textContent : '';
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      let ok = false;
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch {
        const tmp = document.createElement('textarea');
        tmp.value = value;
        tmp.setAttribute('readonly', '');
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        tmp.remove();
      }
      if (label) {
        label.textContent = ok ? 'Copied ✓' : value;
        window.setTimeout(() => { label.textContent = original; }, 2200);
      }
    });
  });

  /* ---------- flip cards (Work, Experience, Skills): flip in sequence, title changes colour, text types out.
     Each card resets once it has fully left the screen, so the whole effect plays again on every visit. ---------- */
  const small = window.matchMedia('(max-width: 760px)');

  const setupFlipGroup = (group) => {
    const cards = [...group.querySelectorAll('[data-flip]')];
    if (!cards.length) return;
    const state = new Map();

    cards.forEach((card) => {
      const s = { timers: [], typers: [] };
      // a card can hold several typed lines (e.g. experience bullets); they type one after another
      card.querySelectorAll('[data-type]').forEach((p) => {
        const text = p.textContent.trim().replace(/\s+/g, ' ');
        // screen readers get the whole sentence at once; the animated copy is hidden from them
        const full = document.createElement('span');
        full.className = 'sr-only';
        full.textContent = text;
        const shown = document.createElement('span');
        shown.setAttribute('aria-hidden', 'true');
        const typed = document.createTextNode('');
        const caret = document.createElement('span');
        caret.className = 'caret';
        const rest = document.createElement('span');
        rest.className = 'type-rest';
        rest.textContent = text;
        shown.append(typed, caret, rest);
        p.replaceChildren(full, shown);
        s.typers.push({ p, text, typed, rest });
      });
      state.set(card, s);
    });

    group.classList.add('fx');

    const later = (card, fn, ms) => state.get(card).timers.push(window.setTimeout(fn, ms));

    const typeOut = (card) => {
      const { typers } = state.get(card);
      if (!typers.length) return;
      // short text types at a steady pace; longer text speeds up so a card never takes much more than ~2s
      const chars = typers.reduce((n, t) => n + t.text.length, 0);
      const budget = (small.matches ? 1700 : 2100) + (typers.length - 1) * 500;
      const base = Math.min(small.matches ? 15 : 21, budget / chars);
      let line = 0;
      const typeLine = () => {
        const t = typers[line];
        t.p.classList.add('is-typing');
        let i = 0;
        const step = () => {
          i += 1;
          t.typed.textContent = t.text.slice(0, i);
          t.rest.textContent = t.text.slice(i);
          if (i >= t.text.length) {
            t.p.classList.remove('is-typing');
            t.p.classList.add('is-typed');
            line += 1;
            if (line < typers.length) later(card, typeLine, base * 8);
            return;
          }
          const pause = /[,;.:]/.test(t.text[i - 1]) ? base * 5 : 0;
          later(card, step, base * (0.55 + Math.random() * 0.9) + pause);
        };
        step();
      };
      typeLine();
    };

    const flip = (card) => {
      card.classList.add('is-flipped');
      // start typing once the front face has turned to face the reader
      later(card, () => typeOut(card), small.matches ? 620 : 780);
    };

    const reset = (card) => {
      const s = state.get(card);
      s.timers.forEach((id) => window.clearTimeout(id));
      s.timers = [];
      card.classList.remove('is-flipped', 'is-in');
      s.typers.forEach((t) => {
        t.typed.textContent = '';
        t.rest.textContent = t.text;
        t.p.classList.remove('is-typing', 'is-typed');
      });
    };

    // cards that come into view together flip one after another
    const queue = [];
    let lastStart = -Infinity;
    let timer = 0;
    const gap = () => (small.matches ? 110 : 190);
    const runQueue = () => {
      timer = 0;
      if (!queue.length) return;
      const wait = lastStart + gap() - performance.now();
      if (wait > 0) {
        timer = window.setTimeout(runQueue, wait);
        return;
      }
      lastStart = performance.now();
      flip(queue.shift());
      if (queue.length) timer = window.setTimeout(runQueue, gap());
    };

    const enterAt = Number(group.dataset.flipThreshold) || 0.3;
    const observer = new IntersectionObserver((entries) => {
      const entering = [];
      entries.forEach(({ target: card, isIntersecting, intersectionRatio }) => {
        if (isIntersecting && intersectionRatio >= enterAt * 0.9) {
          if (!card.classList.contains('is-in')) {
            card.classList.add('is-in');
            entering.push(card);
          }
        } else if (!isIntersecting) {
          const queued = queue.indexOf(card);
          if (queued > -1) queue.splice(queued, 1);
          reset(card);
        }
      });
      entering.sort((x, y) => cards.indexOf(x) - cards.indexOf(y)).forEach((card) => queue.push(card));
      if (!timer) runQueue();
    }, { threshold: [0, enterAt], rootMargin: '0px 0px -6% 0px' });
    cards.forEach((card) => observer.observe(card));
  };

  if (!reduceMotion && 'IntersectionObserver' in window) {
    document.querySelectorAll('[data-flip-group]').forEach(setupFlipGroup);
  }

  /* ---------- hero: live workflow card ---------- */
  const flow = document.querySelector('[data-flow]');
  let restartFlow = () => {};
  if (flow) {
    const steps = [...flow.querySelectorAll('.flow-step')];
    const list = flow.querySelector('.flow-steps');
    const status = flow.querySelector('[data-flow-status]');
    const gate = flow.querySelector('[data-flow-gate]');
    const bar = flow.querySelector('[data-flow-bar]');
    const last = steps.length - 1;

    const render = (index) => {
      steps.forEach((s, i) => {
        s.classList.toggle('is-done', i < index);
        s.classList.toggle('is-active', i === index);
      });
      const done = index > last;
      list.style.setProperty('--flow', String(clamp(index, 0, last) / last));
      bar.style.setProperty('--gate', String(clamp(index / steps.length, 0, 1)));
      status.textContent = done ? 'Released' : 'Running';
      status.classList.toggle('is-done', done);
      gate.textContent = done ? 'Criteria met ✓' : index >= 3 ? 'Awaiting approval' : 'Checking criteria';
      gate.classList.toggle('is-pass', done);
    };

    if (reduceMotion) {
      render(steps.length);
    } else {
      let index = 0;
      let timer = 0;
      const tick = () => {
        render(index);
        const delay = index > last ? 2600 : index === 3 ? 1700 : 1150;
        index = index > last ? 0 : index + 1;
        timer = window.setTimeout(tick, delay);
      };
      // start after the card's entrance animation
      timer = window.setTimeout(tick, 1300);
      restartFlow = () => {
        window.clearTimeout(timer);
        index = 0;
        render(0);
        timer = window.setTimeout(tick, 1300);
      };
      document.addEventListener('visibilitychange', () => {
        window.clearTimeout(timer);
        if (!document.hidden) timer = window.setTimeout(tick, 600);
      });
    }
  }

  /* ---------- hero: replay the entrance animations on every return ---------- */
  const heroSection = document.querySelector('[data-hero]');
  if (heroSection && !reduceMotion && 'IntersectionObserver' in window) {
    let left = false;
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        heroSection.classList.add('is-reset');
        left = true;
      } else if (left && entry.intersectionRatio >= 0.2) {
        heroSection.classList.remove('is-reset');
        left = false;
        restartFlow();
      }
    }, { threshold: [0, 0.25] }).observe(heroSection);
  }

  /* ---------- hero: signal network canvas ---------- */
  const canvas = document.querySelector('[data-network]');
  const hero = document.querySelector('[data-hero]');
  if (canvas && hero && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const LINK = 150;
    const RED = '255, 59, 71';
    let w = 0;
    let h = 0;
    let nodes = [];
    let pulses = [];
    let raf = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999 };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(clamp((w * h) / 15000, 24, 86));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.4 + 0.9,
        hot: Math.random() < 0.14,
        flash: 0,
      }));
      pulses = [];
    };

    const neighbours = (n) => nodes.filter((m) => m !== n && (m.x - n.x) ** 2 + (m.y - n.y) ** 2 < LINK * LINK);

    const spawnPulse = (from) => {
      const near = neighbours(from);
      if (!near.length) return;
      const to = near[(Math.random() * near.length) | 0];
      pulses.push({ a: from, b: to, t: 0, speed: 0.012 + Math.random() * 0.014, hops: 0 });
    };

    const draw = (animate) => {
      ctx.clearRect(0, 0, w, h);

      if (animate) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -20) n.x = w + 20; else if (n.x > w + 20) n.x = -20;
          if (n.y < -20) n.y = h + 20; else if (n.y > h + 20) n.y = -20;
          if (n.flash > 0) n.flash -= 0.025;
        }
      }

      // edges
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          const d = Math.sqrt(d2);
          const mx = (a.x + b.x) / 2 - pointer.x;
          const my = (a.y + b.y) / 2 - pointer.y;
          const near = Math.max(0, 1 - Math.sqrt(mx * mx + my * my) / 220);
          const alpha = (1 - d / LINK) * (0.13 + near * 0.35);
          ctx.strokeStyle = near > 0.05 ? `rgba(${RED}, ${alpha})` : `rgba(255, 255, 255, ${alpha * 0.8})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // pulses travelling along edges
      if (animate) {
        if (pulses.length < 14 && Math.random() < 0.06) spawnPulse(nodes[(Math.random() * nodes.length) | 0]);
        ctx.globalCompositeOperation = 'lighter';
        pulses = pulses.filter((p) => {
          p.t += p.speed;
          const x = p.a.x + (p.b.x - p.a.x) * p.t;
          const y = p.a.y + (p.b.y - p.a.y) * p.t;
          // short glowing tail
          const tx = p.a.x + (p.b.x - p.a.x) * Math.max(0, p.t - 0.18);
          const ty = p.a.y + (p.b.y - p.a.y) * Math.max(0, p.t - 0.18);
          const grad = ctx.createLinearGradient(tx, ty, x, y);
          grad.addColorStop(0, `rgba(${RED}, 0)`);
          grad.addColorStop(1, `rgba(${RED}, 0.9)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.fillStyle = `rgba(${RED}, 0.25)`;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 210, 212, 0.95)';
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, Math.PI * 2);
          ctx.fill();

          if (p.t < 1) return true;
          p.b.flash = 1;
          // keep the signal moving through the network
          if (p.hops < 4 && Math.random() < 0.7) {
            const near = neighbours(p.b).filter((m) => m !== p.a);
            if (near.length) {
              const next = near[(Math.random() * near.length) | 0];
              p.a = p.b;
              p.b = next;
              p.t = 0;
              p.hops += 1;
              return true;
            }
          }
          return false;
        });
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 1;
      }

      // nodes
      for (const n of nodes) {
        const dx = n.x - pointer.x;
        const dy = n.y - pointer.y;
        const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 180);
        const glow = Math.max(n.flash, near);
        if (n.hot || glow > 0.05) {
          ctx.fillStyle = `rgba(${RED}, ${0.12 + glow * 0.25})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 4 + glow * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = n.hot || glow > 0.3 ? `rgba(${RED}, ${0.75 + glow * 0.25})` : `rgba(255, 255, 255, ${0.35 + near * 0.4})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + glow * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      draw(true);
      raf = window.requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduceMotion || raf || !visible || document.hidden) return;
      raf = window.requestAnimationFrame(loop);
    };
    const stop = () => {
      window.cancelAnimationFrame(raf);
      raf = 0;
    };

    build();
    draw(false);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start(); else stop();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        build();
        draw(false);
      }, 150);
    });

    if (finePointer) {
      hero.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        if (reduceMotion) draw(false);
      });
      hero.addEventListener('pointerleave', () => {
        pointer.x = -9999;
        pointer.y = -9999;
        if (reduceMotion) draw(false);
      });
    }

    motionQuery.addEventListener?.('change', (e) => {
      reduceMotion = e.matches;
      if (reduceMotion) { stop(); draw(false); } else start();
    });

    start();
  }
})();
