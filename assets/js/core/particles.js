/**
 * Obsidian Studio Subtle Deep-Space Starfield (Gravitational Lensing Ready)
 * Sparse, quiet micro-specks that drift gently and lens lightly near cursor gravity.
 */

const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

try {
    sessionStorage.removeItem('particlesData');
} catch (_) {}

let width = 0;
let height = 0;
let stars = [];

const pointer = {
    x: -1000,
    y: -1000,
    active: false
};

window.addEventListener('mousemove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
}, { passive: true });

window.addEventListener('mouseleave', () => {
    pointer.active = false;
}, { passive: true });

function buildStars() {
    const isMobile = width < 768;
    const count = isMobile ? 16 : 32;
    stars = [];
    for (let i = 0; i < count; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: 0.55 + Math.random() * 0.9,
            vx: (Math.random() - 0.5) * 0.16,
            vy: (Math.random() - 0.5) * 0.16,
            alpha: 0.10 + Math.random() * 0.22,
            phase: Math.random() * Math.PI * 2,
            emerald: i % 4 === 0,
            depth: 0.4 + Math.random() * 0.8
        });
    }
}

function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function drawFrame(timeMs) {
    ctx.clearRect(0, 0, width, height);

    const t = (timeMs || 0) * 0.001;
    const scrollY = window.scrollY;
    const isLight = document.body.classList.contains('light-mode');
    const isMobile = width < 768;

    for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < 0) s.x = width;
        if (s.x > width) s.x = 0;
        if (s.y < 0) s.y = height;
        if (s.y > height) s.y = 0;

        let drawX = s.x;
        let drawY = (s.y - scrollY * 0.06 * s.depth) % height;
        if (drawY < 0) drawY += height;

        // Light gravitational pull toward cursor to match spacetime fabric distortion
        if (pointer.active && !isMobile) {
            const dx = pointer.x - drawX;
            const dy = pointer.y - drawY;
            const d2 = dx * dx + dy * dy;
            if (d2 < 260 * 260 && d2 > 4) {
                const d = Math.sqrt(d2);
                const gauss = Math.exp(-d2 / (2 * 100 * 100));
                const pull = 24 * (d / (d + 22)) * gauss;
                drawX += (dx / d) * pull;
                drawY += (dy / d) * pull;
            }
        }

        const twinkle = 0.75 + Math.sin(t * 1.3 + s.phase) * 0.25;
        let alpha = s.alpha * twinkle;
        let rgb = s.emerald ? '0, 255, 102' : '245, 245, 245';
        if (isLight) {
            rgb = s.emerald ? '16, 120, 72' : '15, 23, 42';
            alpha *= 0.55;
        }

        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(drawX, drawY, s.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReducedMotion) {
    drawFrame(0);
} else {
    function loop(ts) {
        drawFrame(ts);
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
}
