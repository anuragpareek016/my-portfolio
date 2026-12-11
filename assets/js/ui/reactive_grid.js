/* ==========================================================================
   OBSIDIAN STUDIO ARCHITECTURAL GRID & FLASHLIGHT ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.createElement('canvas');
    canvas.id = 'reactive-grid-canvas';
    Object.assign(canvas.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100vw',
        height: '100vh',
        zIndex: '-1',
        pointerEvents: 'none'
    });
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d', { alpha: true });
    let width = 0;
    let height = 0;

    const GRID_SIZE = 64;
    const TICK_ARM = 3;
    let gridPath = new Path2D();
    let tickPath = new Path2D();

    const isSnake = window.location.pathname.includes('snake');

    function getThemePalette() {
        const isLight = document.body.classList.contains('light-mode');
        if (isLight) {
            return {
                isLight: true,
                lineRGB: '15, 23, 42',
                baseLineAlpha: 0.036,
                baseTickAlpha: 0.11,
                accentRGB: '15, 23, 42',
                rimRGB: '71, 85, 105',
                composite: 'source-over'
            };
        }
        return {
            isLight: false,
            lineRGB: '255, 255, 255',
            baseLineAlpha: 0.032,
            baseTickAlpha: 0.095,
            accentRGB: isSnake ? '0, 255, 65' : '0, 255, 102',
            rimRGB: '245, 245, 245',
            composite: 'lighter'
        };
    }

    let palette = getThemePalette();
    window.updateGridTheme = function () {
        palette = getThemePalette();
    };
    new MutationObserver(() => {
        palette = getThemePalette();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    function buildGridPaths() {
        gridPath = new Path2D();
        tickPath = new Path2D();

        for (let x = 0; x <= width; x += GRID_SIZE) {
            gridPath.moveTo(x, 0);
            gridPath.lineTo(x, height);
        }
        for (let y = 0; y <= height; y += GRID_SIZE) {
            gridPath.moveTo(0, y);
            gridPath.lineTo(width, y);
        }
        for (let x = 0; x <= width; x += GRID_SIZE) {
            for (let y = 0; y <= height; y += GRID_SIZE) {
                tickPath.moveTo(x - TICK_ARM, y);
                tickPath.lineTo(x + TICK_ARM, y);
                tickPath.moveTo(x, y - TICK_ARM);
                tickPath.lineTo(x, y + TICK_ARM);
            }
        }
    }

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildGridPaths();
    }

    window.addEventListener('resize', resize);
    resize();

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const activeTargets = new Map();

    let targetMouseX = -1000;
    let targetMouseY = -1000;
    let smoothMouseX = -1000;
    let smoothMouseY = -1000;

    document.addEventListener('mousemove', (e) => {
        targetMouseX = e.clientX;
        targetMouseY = e.clientY;
        if (smoothMouseX < -500) {
            smoothMouseX = targetMouseX;
            smoothMouseY = targetMouseY;
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        targetMouseX = -1000;
        targetMouseY = -1000;
    }, { passive: true });

    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    let currentScrollIntensity = 0;

    const interactiveSelectors = 'a, button, .card, .glass, .project-card, .certificate-card, .game-card, .article-card, .timeline-content, .ide-tab, [onclick], .social-link, .dsa-container, .contact-container, .hero-visual';

    document.addEventListener('mouseover', (e) => {
        const target = e.target.closest(interactiveSelectors);
        if (target && !activeTargets.has(target)) {
            activeTargets.set(target, { intensity: 0, targetIntensity: 1 });
        }
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
        const target = e.target.closest(interactiveSelectors);
        if (target) {
            const data = activeTargets.get(target);
            if (data) data.targetIntensity = 0;
        }
    }, { passive: true });

    let lastTime = performance.now();

    function render(time) {
        const dt = (time - lastTime) / 1000;
        lastTime = time;
        if (dt > 0.15) return requestAnimationFrame(render);

        ctx.clearRect(0, 0, width, height);

        const currentScroll = window.scrollY;
        scrollVelocity = currentScroll - lastScrollY;
        lastScrollY = currentScroll;
        const targetScrollIntensity = Math.min(Math.abs(scrollVelocity) * 0.0012, 0.025);
        currentScrollIntensity += (targetScrollIntensity - currentScrollIntensity) * 0.1;

        if (targetMouseX > -500) {
            smoothMouseX += (targetMouseX - smoothMouseX) * 0.16;
            smoothMouseY += (targetMouseY - smoothMouseY) * 0.16;
        } else {
            smoothMouseX = -1000;
            smoothMouseY = -1000;
        }

        // Layer 1: Clean 64px architectural grid & crosshairs
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${palette.lineRGB}, ${palette.baseLineAlpha + currentScrollIntensity})`;
        ctx.stroke(gridPath);

        ctx.strokeStyle = `rgba(${palette.lineRGB}, ${palette.baseTickAlpha + currentScrollIntensity})`;
        ctx.stroke(tickPath);

        // Layer 2: Soft radial vignette fade toward viewport edges
        const cx = width * 0.5;
        const cy = height * 0.42;
        const maxR = Math.hypot(width, height) * 0.62;
        const vignette = ctx.createRadialGradient(cx, cy, maxR * 0.18, cx, cy, maxR);
        vignette.addColorStop(0, 'rgba(0, 0, 0, 1)');
        vignette.addColorStop(0.65, 'rgba(0, 0, 0, 0.55)');
        vignette.addColorStop(1, 'rgba(0, 0, 0, 0.10)');
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, width, height);

        if (prefersReducedMotion) return;

        // Layer 3: Subtle interactive element ambient rim
        ctx.globalCompositeOperation = palette.composite;
        for (const [el, data] of activeTargets.entries()) {
            data.intensity += (data.targetIntensity - data.intensity) * 0.08;
            if (data.intensity < 0.01 && data.targetIntensity === 0) {
                activeTargets.delete(el);
                continue;
            }
            const rect = el.getBoundingClientRect();
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;
            if (x < -350 || x > width + 350 || y < -350 || y > height + 350) continue;

            const radius = Math.max(240, rect.width * 0.65);
            const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
            grad.addColorStop(0, `rgba(${palette.accentRGB}, ${(palette.isLight ? 0.07 : 0.09) * data.intensity})`);
            grad.addColorStop(0.55, `rgba(${palette.rimRGB}, ${(palette.isLight ? 0.03 : 0.045) * data.intensity})`);
            grad.addColorStop(1, `rgba(${palette.accentRGB}, 0)`);

            ctx.strokeStyle = grad;
            ctx.lineWidth = 1;
            ctx.stroke(gridPath);
        }

        // Layer 4: Silky 380px Studio Flashlight Beam
        if (smoothMouseX > -500 && smoothMouseY > -500) {
            const flashRadius = 380;

            const ambientGlow = ctx.createRadialGradient(smoothMouseX, smoothMouseY, 0, smoothMouseX, smoothMouseY, flashRadius);
            ambientGlow.addColorStop(0, palette.isLight ? 'rgba(15, 23, 42, 0.028)' : 'rgba(0, 255, 102, 0.028)');
            ambientGlow.addColorStop(0.5, palette.isLight ? 'rgba(15, 23, 42, 0.01)' : 'rgba(245, 245, 245, 0.012)');
            ambientGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = ambientGlow;
            ctx.beginPath();
            ctx.arc(smoothMouseX, smoothMouseY, flashRadius, 0, Math.PI * 2);
            ctx.fill();

            const lineFlash = ctx.createRadialGradient(smoothMouseX, smoothMouseY, 0, smoothMouseX, smoothMouseY, flashRadius);
            lineFlash.addColorStop(0, `rgba(${palette.accentRGB}, ${palette.isLight ? 0.13 : 0.14})`);
            lineFlash.addColorStop(0.45, `rgba(${palette.rimRGB}, ${palette.isLight ? 0.06 : 0.075})`);
            lineFlash.addColorStop(1, `rgba(${palette.accentRGB}, 0)`);
            ctx.strokeStyle = lineFlash;
            ctx.lineWidth = 1;
            ctx.stroke(gridPath);

            const tickFlash = ctx.createRadialGradient(smoothMouseX, smoothMouseY, 0, smoothMouseX, smoothMouseY, flashRadius * 0.85);
            tickFlash.addColorStop(0, `rgba(${palette.accentRGB}, ${palette.isLight ? 0.28 : 0.34})`);
            tickFlash.addColorStop(0.5, `rgba(${palette.rimRGB}, ${palette.isLight ? 0.12 : 0.16})`);
            tickFlash.addColorStop(1, `rgba(${palette.accentRGB}, 0)`);
            ctx.strokeStyle = tickFlash;
            ctx.lineWidth = 1.25;
            ctx.stroke(tickPath);
        }

        requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
});
