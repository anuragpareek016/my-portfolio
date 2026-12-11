/**
 * 3D Vector Embedding / Neural Sphere Engine
 * Interactive 3D Fibonacci point-cloud lattice with depth-sorted nodes,
 * k-nearest-neighbor geodesic connections, scroll parallax, cursor orbit & ripple.
 */

const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

try {
    sessionStorage.removeItem('particlesData');
} catch (_) {}

let width = 0;
let height = 0;
let sphereNodes = [];
let sphereEdges = [];
let ambientDust = [];

const pointer = {
    x: null,
    y: null,
    normX: 0,
    normY: 0,
    active: false
};

let camTiltX = 0.22;
let camTiltY = 0;
let baseRotY = 0;
let baseRotX = 0;
let clickWave = 0;
let clickOrigin = { x: 0, y: 0, z: 1 };

window.addEventListener('mousemove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.normX = (e.clientX / Math.max(width, 1)) - 0.5;
    pointer.normY = (e.clientY / Math.max(height, 1)) - 0.5;
    pointer.active = true;
}, { passive: true });

window.addEventListener('mouseleave', () => {
    pointer.active = false;
}, { passive: true });

window.addEventListener('click', (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    clickWave = 1;
    const nx = ((e.clientX / Math.max(width, 1)) - 0.5) * 2;
    const ny = ((e.clientY / Math.max(height, 1)) - 0.5) * 2;
    const len = Math.hypot(nx, ny, 0.7) || 1;
    clickOrigin = { x: nx / len, y: ny / len, z: 0.7 / len };
}, { passive: true });

function buildScene() {
    const isMobile = width < 768;
    const nodeCount = isMobile ? 48 : 88;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    sphereNodes = [];
    for (let i = 0; i < nodeCount; i++) {
        const y = 1 - (i / (nodeCount - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const x = Math.cos(theta) * r;
        const z = Math.sin(theta) * r;

        sphereNodes.push({
            ux: x,
            uy: y,
            uz: z,
            phase: i * 0.37,
            isAccent: i % 4 === 0,
            displacement: 0,
            px: 0,
            py: 0,
            pz: 0,
            scale: 1,
            depthNorm: 0.5
        });
    }

    // Precompute k=3 nearest geodesic neighbors per node (O(N) edges per frame)
    const edgeSet = new Set();
    sphereEdges = [];
    const k = isMobile ? 2 : 3;

    for (let i = 0; i < nodeCount; i++) {
        const dists = [];
        const a = sphereNodes[i];
        for (let j = 0; j < nodeCount; j++) {
            if (i === j) continue;
            const b = sphereNodes[j];
            const dx = a.ux - b.ux;
            const dy = a.uy - b.uy;
            const dz = a.uz - b.uz;
            dists.push({ idx: j, d2: dx * dx + dy * dy + dz * dz });
        }
        dists.sort((m, n) => m.d2 - n.d2);
        for (let n = 0; n < k; n++) {
            const j = dists[n].idx;
            const minIdx = Math.min(i, j);
            const maxIdx = Math.max(i, j);
            const key = `${minIdx}-${maxIdx}`;
            if (!edgeSet.has(key)) {
                edgeSet.add(key);
                sphereEdges.push([minIdx, maxIdx, i % 5 === 0 || j % 5 === 0]);
            }
        }
    }

    // Ambient far/mid space depth dust motes
    const dustCount = isMobile ? 14 : 28;
    ambientDust = [];
    for (let i = 0; i < dustCount; i++) {
        ambientDust.push({
            x: Math.random() * width,
            y: Math.random() * height,
            zDepth: 0.4 + Math.random() * 0.9,
            size: 0.65 + Math.random() * 1.1,
            vx: (Math.random() - 0.5) * 0.18,
            vy: (Math.random() - 0.5) * 0.18,
            alpha: 0.12 + Math.random() * 0.22,
            emerald: i % 3 === 0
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
    buildScene();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function renderFrame(timeMs) {
    ctx.clearRect(0, 0, width, height);

    const t = (timeMs || 0) * 0.001;
    const scrollY = window.scrollY;
    const isLight = document.body.classList.contains('light-mode');
    const isMobile = width < 768;

    // Smooth camera orbit from pointer + scroll
    const targetTiltX = 0.22 + (pointer.active ? pointer.normY * 0.65 : Math.sin(t * 0.35) * 0.08);
    const targetTiltY = pointer.active ? pointer.normX * 0.85 : 0;
    camTiltX += (targetTiltX - camTiltX) * 0.045;
    camTiltY += (targetTiltY - camTiltY) * 0.045;

    baseRotY += 0.0028;
    baseRotX += 0.0007;
    if (clickWave > 0.002) {
        clickWave *= 0.94;
    } else {
        clickWave = 0;
    }

    const totalRotY = baseRotY + camTiltY + scrollY * 0.0014;
    const totalRotX = baseRotX + camTiltX + scrollY * 0.0005;

    const cosY = Math.cos(totalRotY);
    const sinY = Math.sin(totalRotY);
    const cosX = Math.cos(totalRotX);
    const sinX = Math.sin(totalRotX);

    // Sphere framing: spans central-right visual balance on desktop, centered on mobile
    const sphereCenterX = isMobile ? width * 0.50 : width * 0.56;
    const sphereCenterY = isMobile ? height * 0.44 : height * 0.50;
    const sphereRadius = isMobile
        ? Math.min(width, height) * 0.40
        : Math.min(width * 0.26, height * 0.37);
    const fov = sphereRadius * 2.8;

    // 1. Background subtle ambient spatial dust
    for (let i = 0; i < ambientDust.length; i++) {
        const d = ambientDust[i];
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0) d.x = width;
        if (d.x > width) d.x = 0;
        if (d.y < 0) d.y = height;
        if (d.y > height) d.y = 0;

        let drawY = (d.y - scrollY * 0.06 * d.zDepth) % height;
        if (drawY < 0) drawY += height;

        let rgb = d.emerald ? '0, 255, 102' : '245, 245, 245';
        let alpha = d.alpha;
        if (isLight) {
            rgb = d.emerald ? '16, 120, 72' : '15, 23, 42';
            alpha *= 0.55;
        }
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, drawY, d.size, 0, Math.PI * 2);
        ctx.fill();
    }

    // 2. Transform and project all 3D Fibonacci sphere vertices
    for (let i = 0; i < sphereNodes.length; i++) {
        const n = sphereNodes[i];

        // Organic breathing + click shockwave ripple
        const breathe = 1 + Math.sin(t * 1.4 + n.phase) * 0.025;
        let radialBoost = breathe;
        if (clickWave > 0.01) {
            const dotClick = n.ux * clickOrigin.x + n.uy * clickOrigin.y + n.uz * clickOrigin.z;
            radialBoost += Math.max(0, dotClick) * clickWave * 0.16;
        }

        // Rotate Y then X
        const x1 = n.ux * cosY - n.uz * sinY;
        const z1 = n.ux * sinY + n.uz * cosY;
        const y2 = n.uy * cosX - z1 * sinX;
        const z2 = n.uy * sinX + z1 * cosX;

        const worldX = x1 * sphereRadius * radialBoost;
        const worldY = y2 * sphereRadius * radialBoost;
        const worldZ = z2 * sphereRadius * radialBoost;

        const depthOffset = sphereRadius * 1.35;
        const scale = fov / Math.max(60, fov + worldZ + depthOffset);

        let projX = sphereCenterX + worldX * scale;
        let projY = sphereCenterY + worldY * scale;

        // Cursor local magnetic surface ripple on front-facing nodes
        let hoverTarget = 0;
        if (pointer.active && !isMobile) {
            const dx = projX - pointer.x;
            const dy = projY - pointer.y;
            const dist = Math.hypot(dx, dy);
            const attractRadius = 190;
            if (dist < attractRadius && dist > 1) {
                const factor = (attractRadius - dist) / attractRadius;
                hoverTarget = factor * 14;
                projX += (dx / dist) * hoverTarget * 0.6;
                projY += (dy / dist) * hoverTarget * 0.6;
            }
        }
        n.displacement += (hoverTarget - n.displacement) * 0.12;

        n.px = projX;
        n.py = projY;
        n.pz = worldZ;
        n.scale = scale;
        // 0 at back pole (-sphereRadius), 1 at front pole (+sphereRadius)
        n.depthNorm = Math.min(1, Math.max(0, (sphereRadius - worldZ) / (sphereRadius * 2)));
    }

    // 3. Draw 3D Neural / Vector edges sorted subtly by average depth
    ctx.lineCap = 'round';
    for (let i = 0; i < sphereEdges.length; i++) {
        const [aIdx, bIdx, accentEdge] = sphereEdges[i];
        const a = sphereNodes[aIdx];
        const b = sphereNodes[bIdx];
        const avgDepth = (a.depthNorm + b.depthNorm) * 0.5;

        let alpha;
        let rgb;
        if (isLight) {
            rgb = accentEdge ? '16, 120, 72' : '15, 23, 42';
            alpha = (0.04 + avgDepth * (accentEdge ? 0.20 : 0.13)) * (isMobile ? 0.58 : 1);
        } else {
            rgb = accentEdge ? '0, 255, 102' : '245, 245, 245';
            alpha = (0.035 + avgDepth * (accentEdge ? 0.28 : 0.14)) * (isMobile ? 0.58 : 1);
        }

        ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 0.55 + avgDepth * 0.9;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
    }

    // 4. Draw depth-sorted 3D nodes back-to-front
    const sorted = sphereNodes.slice().sort((a, b) => b.pz - a.pz);
    for (let i = 0; i < sorted.length; i++) {
        const n = sorted[i];
        const d = n.depthNorm;
        const nodeRadius = (0.9 + d * 2.1) * (n.isAccent ? 1.25 : 1.0);

        let rgb;
        let alpha;
        if (isLight) {
            rgb = n.isAccent ? '16, 120, 72' : '15, 23, 42';
            alpha = (0.14 + d * (n.isAccent ? 0.58 : 0.36)) * (isMobile ? 0.58 : 1);
        } else {
            rgb = n.isAccent ? '0, 255, 102' : '245, 245, 245';
            alpha = (0.14 + d * (n.isAccent ? 0.72 : 0.44)) * (isMobile ? 0.58 : 1);
        }

        // Subtle emerald halo on front accent nodes
        if (n.isAccent && d > 0.55) {
            ctx.fillStyle = isLight
                ? `rgba(16, 120, 72, ${(d * 0.12 * (isMobile ? 0.5 : 1)).toFixed(3)})`
                : `rgba(0, 255, 102, ${(d * 0.22 * (isMobile ? 0.5 : 1)).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(n.px, n.py, nodeRadius * 2.8, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.px, n.py, nodeRadius, 0, Math.PI * 2);
        ctx.fill();
    }
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReducedMotion) {
    renderFrame(0);
} else {
    function loop(ts) {
        renderFrame(ts);
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
}
