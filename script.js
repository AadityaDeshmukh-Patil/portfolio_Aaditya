(() => {
  /* ── DOM refs ── */
  const scrollTrack = document.getElementById('scrollTrack');
  const fixedStage = document.getElementById('fixedStage');
  const stage1Wrap = document.getElementById('stage1Wrap');
  const aadityaName = document.getElementById('aadityaName');
  const scrollIndicator = document.getElementById('scrollIndicator');
  const stage2Wrap = document.getElementById('stage2Wrap');
  const cursorExploreBtn = document.getElementById('cursor-explore-btn');
  const stage3Panel = document.getElementById('stage3Panel');
  const backBtn = document.getElementById('backBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const appFeed = document.getElementById('appFeed');
  const glassRows = Array.from(document.querySelectorAll('.glass-row-card'));
  const navLinks = Array.from(document.querySelectorAll('.stage3-nav-link'));
  const sectionSlots = navLinks
    .map(link => document.getElementById(link.dataset.section))
    .filter(Boolean);
  const saiTaskCards = Array.from(document.querySelectorAll('.sai-task-card'));
  const saiToggleAllBtn = document.getElementById('saiToggleAllBtn');
  const copyEmailBtn = document.getElementById('copyEmailBtn');

  /* ── Scroll state ── */
  let targetProgress = 0;
  let currentProgress = 0;
  let rafId = null;

  /* ── Stage 3 state ── */
  let isStage3Open = false;

  /* ── Custom cursor state ── */
  const isTouchDevice = window.matchMedia('(hover: none)').matches;
  let targetMouseX = window.innerWidth * 0.72;
  let targetMouseY = window.innerHeight * 0.55;
  let cursorX = targetMouseX;
  let cursorY = targetMouseY;
  let cursorRafId = null;

  /* ── Helpers ── */
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function getScrollProgress() {
    const max = scrollTrack.offsetHeight - window.innerHeight;
    return max <= 0 ? 0 : clamp(window.scrollY / max, 0, 1);
  }

  /* ── Scroll-driven stage choreography ── */
  function renderScroll() {
    currentProgress += (targetProgress - currentProgress) * 0.14;
    if (Math.abs(targetProgress - currentProgress) < 0.0004) currentProgress = targetProgress;

    /* Phase 1 (0 → 0.5): move AADITYA text downward */
    const movePhase = clamp(currentProgress / 0.5, 0, 1);
    aadityaName.style.transform = `translateY(${movePhase * 100}%)`;
    aadityaName.style.opacity =
      movePhase > 0.85 ? clamp(1 - (movePhase - 0.85) / 0.15, 0, 1).toFixed(4) : '1';
    scrollIndicator.style.opacity = clamp(1 - currentProgress * 4, 0, 1).toFixed(4);

    /* Phase 2 (0.5 → 1): crossfade Stage 1 → Stage 2 */
    const fadePhase = clamp((currentProgress - 0.5) / 0.5, 0, 1);
    stage1Wrap.style.opacity = (1 - fadePhase).toFixed(4);
    stage2Wrap.style.opacity = fadePhase.toFixed(4);

    const s2Interactive = fadePhase > 0.5;
    stage1Wrap.style.pointerEvents = s2Interactive ? 'none' : 'auto';
    stage2Wrap.style.pointerEvents = s2Interactive ? 'auto' : 'none';
    stage2Wrap.setAttribute('aria-hidden', String(!s2Interactive));

    updatePillVisibility();

    if (currentProgress !== targetProgress) {
      rafId = requestAnimationFrame(renderScroll);
    } else {
      rafId = null;
    }
  }

  /* ── Pill button visibility & cursor hiding ── */
  function updatePillVisibility() {
    const show = currentProgress > 0.65 && !isStage3Open;
    cursorExploreBtn.classList.toggle('is-visible', show);
    if (!isTouchDevice) stage2Wrap.classList.toggle('cursor-hidden', show);
  }

  /* ── Smooth cursor tracking ── */
  function renderCursor() {
    if (isTouchDevice) { cursorRafId = null; return; }
    cursorX += (targetMouseX - cursorX) * 0.15;
    cursorY += (targetMouseY - cursorY) * 0.15;
    const bw = cursorExploreBtn.offsetWidth;
    const bh = cursorExploreBtn.offsetHeight;
    cursorExploreBtn.style.transform = `translate3d(${cursorX - bw / 2}px, ${cursorY - bh / 2}px, 0)`;
    if (Math.abs(targetMouseX - cursorX) > 0.2 || Math.abs(targetMouseY - cursorY) > 0.2) {
      cursorRafId = requestAnimationFrame(renderCursor);
    } else {
      cursorRafId = null;
    }
  }

  /* ── IntersectionObserver for scroll-reveal & active section nav ── */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rowObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');
        rowObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  function setActiveNavLink(sectionId) {
    navLinks.forEach(link => {
      const isMatch = link.dataset.section === sectionId;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        setActiveNavLink(entry.target.id);
      }
    });
  }, { root: stage3Panel, rootMargin: '-25% 0px -55% 0px', threshold: 0.01 });

  /* ── Open Stage 3 ── */
  function openStage3() {
    if (isStage3Open) return;
    isStage3Open = true;

    document.body.classList.add('stage3-open');
    fixedStage.classList.add('stage3-pushed');
    fixedStage.style.visibility = 'hidden';

    /* Always reset to Dark Mode on every open */
    applyStage3Theme(false);

    stage3Panel.classList.add('is-open');
    stage3Panel.setAttribute('aria-hidden', 'false');
    stage3Panel.scrollTop = 0;
    appFeed.scrollTop = 0;
    setActiveNavLink('about-me');

    /* Reset row reveals then trigger cascade */
    glassRows.forEach(row => {
      row.classList.toggle('is-revealed', prefersReducedMotion);
    });
    requestAnimationFrame(() => {
      if (!prefersReducedMotion) {
        glassRows.forEach(row => rowObserver.observe(row));
      }
      sectionSlots.forEach(slot => navObserver.observe(slot));
    });

    updatePillVisibility();
    setTimeout(() => backBtn.focus(), 450);
  }

  /* ── Close Stage 3 ── */
  function closeStage3() {
    if (!isStage3Open) return;
    isStage3Open = false;

    rowObserver.disconnect();
    navObserver.disconnect();

    document.body.classList.remove('stage3-open');
    fixedStage.classList.remove('stage3-pushed');
    fixedStage.style.visibility = '';

    stage3Panel.classList.remove('is-open');
    stage3Panel.setAttribute('aria-hidden', 'true');

    updatePillVisibility();
    cursorExploreBtn.focus();
  }

  /* ── Event wiring ── */
  window.addEventListener('scroll', () => {
    targetProgress = getScrollProgress();
    if (!rafId) rafId = requestAnimationFrame(renderScroll);
  }, { passive: true });

  window.addEventListener('resize', () => {
    getScrollProgress();
    if (!rafId) rafId = requestAnimationFrame(renderScroll);
  }, { passive: true });

  window.addEventListener('mousemove', e => {
    if (isTouchDevice) return;
    targetMouseX = e.clientX;
    targetMouseY = e.clientY;
    if (!cursorRafId) cursorRafId = requestAnimationFrame(renderCursor);
  }, { passive: true });

  cursorExploreBtn.addEventListener('click', e => { e.stopPropagation(); openStage3(); });

  /* Clicking Stage 2 background (outside pill) also opens */
  stage2Wrap.addEventListener('click', () => {
    if (currentProgress > 0.65 && !isStage3Open) openStage3();
  });

  backBtn.addEventListener('click', closeStage3);

  /* ── Stage 3 Off-White Mode toggle (no persistence — always dark on open) ── */
  function applyStage3Theme(isOffWhite) {
    stage3Panel.classList.toggle('offwhite-mode', isOffWhite);
    themeToggleBtn.textContent = isOffWhite ? '☾ Dark' : '☀ Off-White';
    themeToggleBtn.setAttribute('aria-pressed', String(isOffWhite));
  }

  themeToggleBtn.addEventListener('click', () => {
    const nextIsOffWhite = !stage3Panel.classList.contains('offwhite-mode');
    applyStage3Theme(nextIsOffWhite);
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isStage3Open) { e.preventDefault(); closeStage3(); }
  });

  /* ── Stage 2 keyboard activation (any non-modifier key opens Stage 3) ── */
  const IGNORED_STAGE2_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Escape']);
  document.addEventListener('keydown', e => {
    if (IGNORED_STAGE2_KEYS.has(e.key)) return;
    if (
      stage2Wrap.getAttribute('aria-hidden') === 'false' &&
      stage3Panel.getAttribute('aria-hidden') === 'true'
    ) {
      e.preventDefault();
      cursorExploreBtn.click();
    }
  });

  /* ── Stage 3 sticky nav smooth scroll ── */
  navLinks.forEach(link => {
    link.addEventListener('click', e => {
      const target = document.getElementById(link.dataset.section);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      setActiveNavLink(target.id);
    });
  });

  /* ── Expandable S&AI PR cards + Expand All / Collapse All ── */
  function setTaskCardExpanded(card, expanded) {
    card.classList.toggle('is-expanded', expanded);
    const btn = card.querySelector('.sai-expand-btn');
    const details = card.querySelector('.sai-task-details');
    if (btn) btn.setAttribute('aria-expanded', String(expanded));
    if (details) details.setAttribute('aria-hidden', String(!expanded));
  }

  function syncToggleAllBtn() {
    if (!saiToggleAllBtn || saiTaskCards.length === 0) return;
    const allExpanded = saiTaskCards.every(card => card.classList.contains('is-expanded'));
    saiToggleAllBtn.textContent = allExpanded ? 'Collapse All' : 'Expand All';
    saiToggleAllBtn.setAttribute('aria-expanded', String(allExpanded));
  }

  saiTaskCards.forEach(card => {
    const btn = card.querySelector('.sai-expand-btn');
    if (!btn) return;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      setTaskCardExpanded(card, !card.classList.contains('is-expanded'));
      syncToggleAllBtn();
    });
    card.addEventListener('click', e => {
      if (e.target.closest('a, button')) return;
      setTaskCardExpanded(card, !card.classList.contains('is-expanded'));
      syncToggleAllBtn();
    });
  });

  if (saiToggleAllBtn) {
    saiToggleAllBtn.addEventListener('click', () => {
      const shouldExpand = !saiTaskCards.every(card => card.classList.contains('is-expanded'));
      saiTaskCards.forEach(card => setTaskCardExpanded(card, shouldExpand));
      syncToggleAllBtn();
    });
  }

  /* ── One-click Copy Email button ── */
  let copyTimerId = null;
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = 'aadityaudp19@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
      } catch (_) {
        const tmp = document.createElement('textarea');
        tmp.value = email;
        tmp.setAttribute('readonly', '');
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
      }
      copyEmailBtn.textContent = 'Copied ✓';
      copyEmailBtn.classList.add('is-copied');
      if (copyTimerId) clearTimeout(copyTimerId);
      copyTimerId = setTimeout(() => {
        copyEmailBtn.textContent = 'Copy';
        copyEmailBtn.classList.remove('is-copied');
        copyTimerId = null;
      }, 2000);
    });
  }

  /* ── Cleanup observers & timers on page unload ── */
  window.addEventListener('pagehide', () => {
    rowObserver.disconnect();
    navObserver.disconnect();
    if (rafId) cancelAnimationFrame(rafId);
    if (cursorRafId) cancelAnimationFrame(cursorRafId);
    if (copyTimerId) clearTimeout(copyTimerId);
  });

  /* ── Init ── */
  targetProgress = getScrollProgress();
  currentProgress = targetProgress;
  renderScroll();
  if (!isTouchDevice) renderCursor();
})();