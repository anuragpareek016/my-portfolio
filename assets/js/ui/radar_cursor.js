/* ==========================================================================
   LIQUID GLASS LENS + KINETIC MICRO-DOT CURSOR
   Borderless frosted glass orb + zero-lag velocity-stretched core dot
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (navigator.msMaxTouchPoints > 0);
    if (isTouchDevice) return;

    const isSnake = window.location.pathname.includes('snake');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Hide native cursor cleanly across interactive surfaces
    const style = document.createElement('style');
    style.innerHTML = `
        .custom-cursor-enabled, .custom-cursor-enabled * {
            cursor: none !important;
        }
    `;
    document.head.appendChild(style);
    document.body.classList.add('custom-cursor-enabled');

    // Outer spring-following borderless Liquid Glass lens + crisp core dot
    const wrapper = document.createElement('div');
    wrapper.id = 'radar-cursor-container';
    wrapper.className = isSnake ? 'cursor-snake-mode' : '';
    wrapper.style.opacity = '0';
    wrapper.innerHTML = `
        <div class="liquid-cursor-lens" id="liquid-cursor-lens"></div>
        <div class="liquid-cursor-core" id="liquid-cursor-core">
            <div class="liquid-cursor-dot" id="liquid-cursor-dot"></div>
        </div>
    `;
    document.body.appendChild(wrapper);

    const lensEl = document.getElementById('liquid-cursor-lens');
    const coreEl = document.getElementById('liquid-cursor-core');
    const dotEl = document.getElementById('liquid-cursor-dot');

    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let coreX = mouseX;
    let coreY = mouseY;
    let lensX = mouseX;
    let lensY = mouseY;
    let velX = 0;
    let velY = 0;
    let stretchScale = 1;
    let stretchAngle = 0;

    let isHoverAction = false;
    let isHoverCard = false;
    let isTextHover = false;
    let isPressed = false;
    let magneticTargetX = 0;
    let magneticTargetY = 0;

    const actionSelectors = 'a, button, [role="button"], [onclick], .btn, .preset-btn, .ide-tab, .project-corner-repo, .hero-brand-link, .category-list li, .theme-toggle-btn, .hud-audio-pill, .nav-links a, .social-link';
    const cardSelectors = '.card, .about-card, .project-card, .certificate-card, .cert-card, .game-card, .article-card, .timeline-content, .exec-card, .ide-hero-card';
    const textInputSelectors = 'input:not([type="button"]):not([type="submit"]):not([type="range"]), textarea, [contenteditable]';

    function setStateClasses(target) {
        if (!target || target === document || target === document.documentElement) {
            isHoverAction = false;
            isHoverCard = false;
            isTextHover = false;
            magneticTargetX = 0;
            magneticTargetY = 0;
            lensEl.classList.remove('is-action', 'is-card', 'is-text', 'is-disabled');
            coreEl.classList.remove('is-action', 'is-card', 'is-text', 'is-disabled');
            return;
        }

        const textEl = target.closest(textInputSelectors);
        const actionEl = target.closest(actionSelectors);
        const cardEl = target.closest(cardSelectors);

        isTextHover = Boolean(textEl);
        isHoverAction = !isTextHover && Boolean(actionEl);
        isHoverCard = !isTextHover && !isHoverAction && Boolean(cardEl);

        lensEl.classList.toggle('is-text', isTextHover);
        coreEl.classList.toggle('is-text', isTextHover);
        lensEl.classList.toggle('is-action', isHoverAction);
        coreEl.classList.toggle('is-action', isHoverAction);
        lensEl.classList.toggle('is-card', isHoverCard);
        coreEl.classList.toggle('is-card', isHoverCard);

        const isDisabled = Boolean(
            target.disabled ||
            (actionEl && (actionEl.disabled || actionEl.classList.contains('disabled'))) ||
            target.closest('[disabled]')
        );
        lensEl.classList.toggle('is-disabled', isDisabled);
        coreEl.classList.toggle('is-disabled', isDisabled);

        if (isHoverAction && actionEl) {
            const rect = actionEl.getBoundingClientRect();
            const cx = rect.left + rect.width * 0.5;
            const cy = rect.top + rect.height * 0.5;
            const dx = cx - mouseX;
            const dy = cy - mouseY;
            const dist = Math.hypot(dx, dy);
            if (dist > 0 && dist < 90 && rect.width < 260) {
                const pull = Math.min(3.5, dist * 0.06);
                magneticTargetX = (dx / dist) * pull;
                magneticTargetY = (dy / dist) * pull;
            } else {
                magneticTargetX = 0;
                magneticTargetY = 0;
            }
        } else {
            magneticTargetX = 0;
            magneticTargetY = 0;
        }
    }

    document.addEventListener('mousemove', (e) => {
        velX = e.clientX - mouseX;
        velY = e.clientY - mouseY;
        mouseX = e.clientX;
        mouseY = e.clientY;
        wrapper.style.opacity = '1';
        setStateClasses(e.target);
    }, { passive: true });

    document.addEventListener('mouseover', (e) => {
        setStateClasses(e.target);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        wrapper.style.opacity = '0';
    });

    document.addEventListener('mouseenter', () => {
        wrapper.style.opacity = '1';
    });

    document.addEventListener('mousedown', () => {
        isPressed = true;
        lensEl.classList.add('is-pressed');
        coreEl.classList.add('is-pressed');

        // Soft diffused glass click ripple at cursor without solid borders
        const ripple = document.createElement('div');
        ripple.className = 'liquid-cursor-ripple';
        coreEl.appendChild(ripple);
        setTimeout(() => ripple.remove(), 420);
    }, { passive: true });

    document.addEventListener('mouseup', () => {
        isPressed = false;
        lensEl.classList.remove('is-pressed');
        coreEl.classList.remove('is-pressed');
    }, { passive: true });

    function tick() {
        // Core dot stays locked to pointer (+ slight magnetic pull on compact CTAs)
        coreX += (mouseX + magneticTargetX - coreX) * 0.65;
        coreY += (mouseY + magneticTargetY - coreY) * 0.65;

        // Trailing Liquid Glass lens glides smoothly behind
        const lensEase = prefersReducedMotion ? 1.0 : 0.28;
        lensX += (mouseX + magneticTargetX * 1.2 - lensX) * lensEase;
        lensY += (mouseY + magneticTargetY * 1.2 - lensY) * lensEase;

        coreEl.style.transform = `translate3d(${coreX.toFixed(2)}px, ${coreY.toFixed(2)}px, 0)`;
        lensEl.style.transform = `translate3d(${lensX.toFixed(2)}px, ${lensY.toFixed(2)}px, 0)`;

        // Subtle kinetic velocity stretch along travel angle (#5)
        const speed = Math.hypot(velX, velY);
        const targetStretch = (!prefersReducedMotion && !isTextHover && !isPressed)
            ? Math.min(1.65, 1.0 + speed * 0.022)
            : 1.0;

        if (speed > 1.2) {
            stretchAngle = Math.atan2(velY, velX) * (180 / Math.PI);
        }
        stretchScale += (targetStretch - stretchScale) * 0.24;
        velX *= 0.72;
        velY *= 0.72;

        const squeezeY = 1.0 / Math.sqrt(Math.max(1.0, stretchScale));
        if (isTextHover) {
            dotEl.style.transform = 'none';
        } else {
            dotEl.style.transform = `rotate(${stretchAngle.toFixed(1)}deg) scale(${stretchScale.toFixed(3)}, ${squeezeY.toFixed(3)})`;
        }

        requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
});
