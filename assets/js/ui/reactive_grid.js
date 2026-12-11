/* ==========================================================================
   SPACETIME FABRIC ARCHITECTURAL GRID ENGINE
   Curves grid sheet smoothly under cursor & planetary hero gravity wells,
   plus gravitational wave ripples on click (Dark & Light Mode).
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

    const GRID_SPACING = 48;
    const SUBDIV_STEP = 14;
    const isSnake = window.location.pathname.includes('snake');

    function getThemePalette() {
        const isLight = document.body.classList.contains('light-mode');
        if (isLight) {
            return {
                isLight: true,
                baseLine: 'rgba(15, 23, 42, 0.055)',
                tickColor: 'rgba(15, 23, 42, 0.14)',
                strainPrimaryRGB: '15, 23, 42',
                strainAccentRGB: '16, 120, 72',
                wellCore: 'rgba(15, 23, 42, 0.065)',
                wellRim: 'rgba(15, 23, 42, 0.10)'
            };
        }
        return {
            isLight: false,
            baseLine: 'rgba(255, 255, 255, 0.052)',
            tickColor: 'rgba(255, 255, 255, 0.15)',
            strainPrimaryRGB: '245, 245, 245',
            strainAccentRGB: isSnake ? '0, 255, 65' : '0, 255, 102',
            wellCore: 'rgba(0, 0, 0, 0.55)',
            wellRim: isSnake ? 'rgba(0, 255, 65, 0.12)' : 'rgba(0, 255, 102, 0.10)'
        };
    }

    let palette = getThemePalette();
    window.updateGridTheme = function () {
        palette = getThemePalette();
    };
    new MutationObserver(() => {
        palette = getThemePalette();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let targetMouseX = -1000;
    let targetMouseY = -1000;
    let smoothMouseX = -1000;
    let smoothMouseY = -1000;
    let pointerActive = false;
    let pointerStrength = 0;

    document.addEventListener('mousemove', (e) => {
        targetMouseX = e.clientX;
        targetMouseY = e.clientY;
        pointerActive = true;
        if (smoothMouseX < -500) {
            smoothMouseX = targetMouseX;
            smoothMouseY = targetMouseY;
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        pointerActive = false;
    }, { passive: true });

    // Gravitational shockwave rings triggered on click
    const ripples = [];
    document.addEventListener('click', (e) => {
        if (prefersReducedMotion) return;
        ripples.push({
            x: e.clientX,
            y: e.clientY,
            radius: 10,
            alpha: 1
        });
        if (ripples.length > 3) ripples.shift();
    }, { passive: true });

    let planetEl = null;
    function getPlanetWell() {
        if (width < 900) return null;
        if (!planetEl) {
            planetEl = document.getElementById('hero-profile-container');
        }
        if (!planetEl) return null;
        const r = planetEl.getBoundingClientRect();
        if (r.width <= 0 || r.bottom < -120 || r.top > height + 120) return null;
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        return {
            x: cx,
            y: cy,
            radius: r.width * 0.85,
            sigma: r.width * 0.44,
            pull: 22
        };
    }

    // Displace a point (ox, oy) across all active spacetime gravity wells & wave ripples
    function warpPoint(ox, oy, wells) {
        let dxTotal = 0;
        let dyTotal = 0;
        let strain = 0;

        for (let i = 0; i < wells.length; i++) {
            const w = wells[i];
            const dx = w.x - ox;
            const dy = w.y - oy;
            const d2 = dx * dx + dy * dy;
            const maxR = w.radius;
            if (d2 >= maxR * maxR || d2 < 0.0001) continue;

            const d = Math.sqrt(d2);
            // Smooth Gaussian spacetime funnel well: bows lines tightly inward around the mass
            const gauss = Math.exp(-d2 / (2 * w.sigma * w.sigma));
            const coreSmooth = d / (d + 22);
            const pull = w.pull * coreSmooth * gauss;

            dxTotal += (dx / d) * pull;
            dyTotal += (dy / d) * pull;
            strain += (Math.abs(pull) / Math.max(w.pull, 1)) + gauss * 0.35;
        }

        for (let i = 0; i < ripples.length; i++) {
            const rp = ripples[i];
            const dx = ox - rp.x;
            const dy = oy - rp.y;
            const d = Math.hypot(dx, dy);
            const band = 56;
            const diff = d - rp.radius;
            if (Math.abs(diff) > band * 2.5 || d < 1) continue;

            const waveEnv = Math.exp(-(diff * diff) / (2 * band * band)) * rp.alpha;
            const amp = 14 * waveEnv * Math.sin((diff / band) * 1.4);
            dxTotal += (dx / d) * amp;
            dyTotal += (dy / d) * amp;
            strain += waveEnv * 0.55;
        }

        return [
            ox + dxTotal,
            oy + dyTotal,
            Math.min(1, strain)
        ];
    }

    function lineIntersectsAnyWell(fixedCoord, isVertical, wells) {
        for (let i = 0; i < wells.length; i++) {
            const w = wells[i];
            const dist = Math.abs(fixedCoord - (isVertical ? w.x : w.y));
            if (dist < w.radius) return true;
        }
        for (let i = 0; i < ripples.length; i++) {
            const rp = ripples[i];
            const dist = Math.abs(fixedCoord - (isVertical ? rp.x : rp.y));
            if (dist < rp.radius + 140) return true;
        }
        return false;
    }

    let lastTime = performance.now();

    function render(time) {
        const dt = Math.min((time - lastTime) / 1000, 0.05);
        lastTime = time;

        ctx.clearRect(0, 0, width, height);

        // Smooth cursor gravity spring inertia
        const targetStrength = pointerActive ? 1 : 0;
        pointerStrength += (targetStrength - pointerStrength) * 0.12;
        if (pointerActive) {
            smoothMouseX += (targetMouseX - smoothMouseX) * 0.18;
            smoothMouseY += (targetMouseY - smoothMouseY) * 0.18;
        }

        // Advance click shockwaves
        for (let i = ripples.length - 1; i >= 0; i--) {
            ripples[i].radius += 520 * dt;
            ripples[i].alpha -= 0.72 * dt;
            if (ripples[i].alpha <= 0.01) ripples.splice(i, 1);
        }

        const wells = [];
        const planet = getPlanetWell();
        if (planet) wells.push(planet);

        const isMobile = width < 768;
        if (!prefersReducedMotion && !isMobile && pointerStrength > 0.02 && smoothMouseX > -300) {
            wells.push({
                x: smoothMouseX,
                y: smoothMouseY,
                radius: 280,
                sigma: 105,
                pull: 38 * pointerStrength
            });
        }

        // Optional subtle gravity dimple glow at cursor center
        if (!prefersReducedMotion && !isMobile && pointerStrength > 0.04 && smoothMouseX > -300) {
            const wellRad = 150 * pointerStrength;
            const pit = ctx.createRadialGradient(smoothMouseX, smoothMouseY, 0, smoothMouseX, smoothMouseY, wellRad);
            pit.addColorStop(0, palette.wellCore);
            pit.addColorStop(0.55, palette.wellRim);
            pit.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = pit;
            ctx.beginPath();
            ctx.arc(smoothMouseX, smoothMouseY, wellRad, 0, Math.PI * 2);
            ctx.fill();
        }

        // Batch straight unwarped lines + warped curved segments for smooth 60fps
        const staticLines = new Path2D();
        const strainedSegments = [];

        const cols = Math.ceil(width / GRID_SPACING) + 1;
        const rows = Math.ceil(height / GRID_SPACING) + 1;

        // Vertical lines
        for (let c = 0; c <= cols; c++) {
            const x = c * GRID_SPACING;
            if (prefersReducedMotion || !lineIntersectsAnyWell(x, true, wells)) {
                staticLines.moveTo(x, 0);
                staticLines.lineTo(x, height);
                continue;
            }
            let prev = warpPoint(x, 0, wells);
            for (let y = SUBDIV_STEP; y <= height + SUBDIV_STEP; y += SUBDIV_STEP) {
                const sy = Math.min(y, height);
                const curr = warpPoint(x, sy, wells);
                const segStrain = Math.max(prev[2], curr[2]);
                if (segStrain > 0.06) {
                    strainedSegments.push([prev[0], prev[1], curr[0], curr[1], segStrain]);
                } else {
                    staticLines.moveTo(prev[0], prev[1]);
                    staticLines.lineTo(curr[0], curr[1]);
                }
                prev = curr;
            }
        }

        // Horizontal lines
        for (let r = 0; r <= rows; r++) {
            const y = r * GRID_SPACING;
            if (prefersReducedMotion || !lineIntersectsAnyWell(y, false, wells)) {
                staticLines.moveTo(0, y);
                staticLines.lineTo(width, y);
                continue;
            }
            let prev = warpPoint(0, y, wells);
            for (let x = SUBDIV_STEP; x <= width + SUBDIV_STEP; x += SUBDIV_STEP) {
                const sx = Math.min(x, width);
                const curr = warpPoint(sx, y, wells);
                const segStrain = Math.max(prev[2], curr[2]);
                if (segStrain > 0.06) {
                    strainedSegments.push([prev[0], prev[1], curr[0], curr[1], segStrain]);
                } else {
                    staticLines.moveTo(prev[0], prev[1]);
                    staticLines.lineTo(curr[0], curr[1]);
                }
                prev = curr;
            }
        }

        // 1. Draw base orthogonal spacetime mesh
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 1;
        ctx.strokeStyle = palette.baseLine;
        ctx.stroke(staticLines);

        // 2. Draw warped curved spacetime segments colored by gravitational tension
        if (strainedSegments.length > 0) {
            ctx.lineCap = 'round';
            // Bucket into 3 strain tiers to minimize stroke() draw calls
            const tiers = [
                { min: 0.06, max: 0.25, alpha: palette.isLight ? 0.13 : 0.14, rgb: palette.strainPrimaryRGB, width: 1.05, path: new Path2D() },
                { min: 0.25, max: 0.55, alpha: palette.isLight ? 0.22 : 0.28, rgb: palette.strainAccentRGB, width: 1.25, path: new Path2D() },
                { min: 0.55, max: 2.00, alpha: palette.isLight ? 0.34 : 0.48, rgb: palette.strainAccentRGB, width: 1.55, path: new Path2D() }
            ];
            for (let i = 0; i < strainedSegments.length; i++) {
                const s = strainedSegments[i];
                const t = s[4] < 0.25 ? tiers[0] : (s[4] < 0.55 ? tiers[1] : tiers[2]);
                t.path.moveTo(s[0], s[1]);
                t.path.lineTo(s[2], s[3]);
            }
            for (let k = 0; k < tiers.length; k++) {
                const t = tiers[k];
                ctx.lineWidth = t.width;
                ctx.strokeStyle = `rgba(${t.rgb}, ${t.alpha})`;
                ctx.stroke(t.path);
            }
        }

        // 3. Draw warped architectural crosshairs at intersections
        const ticksPath = new Path2D();
        const ARM = 2.5;
        for (let c = 0; c <= cols; c++) {
            const ox = c * GRID_SPACING;
            for (let r = 0; r <= rows; r++) {
                const oy = r * GRID_SPACING;
                const pt = prefersReducedMotion ? [ox, oy, 0] : warpPoint(ox, oy, wells);
                ticksPath.moveTo(pt[0] - ARM, pt[1]);
                ticksPath.lineTo(pt[0] + ARM, pt[1]);
                ticksPath.moveTo(pt[0], pt[1] - ARM);
                ticksPath.lineTo(pt[0], pt[1] + ARM);
            }
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = palette.tickColor;
        ctx.stroke(ticksPath);

        if (!prefersReducedMotion) {
            requestAnimationFrame(render);
        }
    }

    if (prefersReducedMotion) {
        render(performance.now());
    } else {
        requestAnimationFrame(render);
    }
});
