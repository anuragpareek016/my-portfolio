/* ==========================================================================
   OPENFRONTIER FLUID NEON MESH + ORGANIC WAVE CONTOUR & FILM GRAIN ENGINE
   Pairs layered CSS radial ribbons (blur 82px–114px) + matte noise overlay
   with transparent WebGL flowing wave contours, liquid comet trail, rounded
   prism hover plates, optical click ripples, eclipse orb halo & mood sync.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const isSnake = window.location.pathname.includes('snake');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Inject Layered Heavily Blurred Fluid Mesh Backdrop (filter: blur(82px..114px))
    const backdrop = document.createElement('div');
    backdrop.className = 'fluid-mesh-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.innerHTML = `
        <div class="fluid-ribbon periwinkle-left"></div>
        <div class="fluid-ribbon violet-bottom-left"></div>
        <div class="fluid-ribbon navy-anchor-top"></div>
        <div class="fluid-ribbon navy-anchor-bottom"></div>
        <div class="fluid-ribbon luminous-arc-1"></div>
        <div class="fluid-ribbon luminous-arc-2"></div>
        <div class="fluid-ribbon magenta-right"></div>
        <div class="fluid-ribbon neon-pink-right"></div>
    `;
    document.body.insertBefore(backdrop, document.body.firstChild);

    // 2. Inject Subtle Fine-Grain Matte Noise Overlay
    const grainEl = document.createElement('div');
    grainEl.className = 'fluid-grain-overlay';
    grainEl.setAttribute('aria-hidden', 'true');
    try {
        const gTile = document.createElement('canvas');
        gTile.width = 160;
        gTile.height = 160;
        const gCtx = gTile.getContext('2d');
        const gImg = gCtx.createImageData(160, 160);
        for (let i = 0; i < gImg.data.length; i += 4) {
            // Triangular-PDF fine matte grain centered around neutral gray 128
            const n = Math.floor(((Math.random() + Math.random()) * 0.5) * 255);
            gImg.data[i] = n;
            gImg.data[i + 1] = n;
            gImg.data[i + 2] = n;
            gImg.data[i + 3] = 255;
        }
        gCtx.putImageData(gImg, 0, 0);
        grainEl.style.backgroundImage = `url(${gTile.toDataURL('image/png')})`;
    } catch (_) {
        // Fallback if canvas data URL restricted
    }
    document.body.insertBefore(grainEl, backdrop.nextSibling);

    // 3. Transparent Interactive Wave-Contour & Prism WebGL Canvas Layer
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

    let targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
    let currentLight = targetLight;

    let width = window.innerWidth || 1;
    let height = window.innerHeight || 1;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pointer & comet ribbon state
    let targetMouseX = 0.56;
    let targetMouseY = 0.48;
    let currentMouseX = 0.56;
    let currentMouseY = 0.48;
    let rawVelX = 0.0;
    let rawVelY = 0.0;
    let smoothVelX = 0.0;
    let smoothVelY = 0.0;
    let hoverGlowFactor = 0.0;

    const TRAIL_LEN = 6;
    const trail = Array.from({ length: TRAIL_LEN }, () => [0.56, 0.48]);
    let trailEnergy = 0.0;

    // Hover rectangle prism plate (cx, cy, hw, hh)
    let hoverRectTarget = [0.5, 0.5, 0.12, 0.08];
    let hoverRectCurrent = [0.5, 0.5, 0.12, 0.08];
    let hoverBoxIntensityTarget = 0.0;
    let hoverBoxIntensityCurrent = 0.0;

    // Portrait / OFL Orb tracking (cx, cy, radiusY_uv, active)
    let orbCurrent = [0.75, 0.50, 0.16, 0.0];
    let orbHoverTarget = 0.0;
    let orbHoverCurrent = 0.0;

    // Tech-icon discipline mood color sync
    let moodColorTarget = [0.52, 0.72, 1.0];
    let moodColorCurrent = [0.52, 0.72, 1.0];
    let moodMixTarget = 0.0;
    let moodMixCurrent = 0.0;

    const MAX_RIPPLES = 4;
    const ripples = Array.from({ length: MAX_RIPPLES }, () => [-10.0, -10.0, -999.0, 0.0]);
    let rippleWriteIdx = 0;

    let pulseTarget = 0.0;
    let pulseCurrent = 0.0;
    let sweepStartSec = -99.0;
    let audioActive = 0.0;

    let currentScrollNorm = 0.0;
    let targetScrollNorm = 0.0;

    const startTime = performance.now();
    function nowSec() {
        return prefersReducedMotion ? 0.0 : (performance.now() - startTime) * 0.001;
    }

    const MOOD_MAP = [
        ['fa-brain', [0.64, 0.36, 1.00]],
        ['fa-chart-line', [0.45, 0.78, 1.00]],
        ['fa-robot', [0.98, 0.35, 0.88]],
        ['fa-network-wired', [0.38, 0.56, 1.00]],
        ['fa-database', [0.74, 0.45, 1.00]],
        ['fa-python', [0.52, 0.76, 1.00]],
        ['fa-cloud', [0.22, 0.86, 1.00]],
        ['fa-terminal', [0.18, 0.94, 0.70]],
        ['fa-code', [1.00, 0.34, 0.72]]
    ];

    function detectIconMood(el) {
        const icon = el.querySelector('i');
        if (!icon) return null;
        const cls = icon.className || '';
        for (const [key, rgb] of MOOD_MAP) {
            if (cls.includes(key)) return rgb;
        }
        return null;
    }

    function measureOrb() {
        const orbEl = document.getElementById('hero-profile-container');
        if (!orbEl || !width || !height) {
            orbCurrent[3] = 0.0;
            return;
        }
        const rect = orbEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.bottom < -120 || rect.top > height + 120) {
            orbCurrent[3] = 0.0;
            return;
        }
        orbCurrent[0] = (rect.left + rect.width * 0.5) / width;
        orbCurrent[1] = 1.0 - ((rect.top + rect.height * 0.5) / height);
        orbCurrent[2] = (rect.height * 0.5) / height;
        orbCurrent[3] = 1.0;
    }

    window.updateGridTheme = function () {
        targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
    };

    const bodyObserver = new MutationObserver(() => {
        targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
    });
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    function pushPointer(clientX, clientY) {
        if (!width || !height) return;
        const nx = clientX / width;
        const ny = 1.0 - (clientY / height);
        const dx = nx - targetMouseX;
        const dy = ny - targetMouseY;
        const stepDist = Math.hypot(dx, dy);
        rawVelX = Math.max(-0.28, Math.min(0.28, rawVelX + dx * 2.4));
        rawVelY = Math.max(-0.28, Math.min(0.28, rawVelY + dy * 2.4));
        targetMouseX = nx;
        targetMouseY = ny;
        hoverGlowFactor = 1.0;
        trailEnergy = Math.min(1.0, trailEnergy + stepDist * 6.5);
    }

    function spawnRipple(clientX, clientY, strength = 1.0) {
        if (!width || !height || prefersReducedMotion) return;
        ripples[rippleWriteIdx] = [
            clientX / width,
            1.0 - (clientY / height),
            nowSec(),
            strength
        ];
        rippleWriteIdx = (rippleWriteIdx + 1) % MAX_RIPPLES;
    }

    function triggerSweep() {
        if (!prefersReducedMotion) {
            sweepStartSec = nowSec();
            pulseTarget = 1.0;
        }
    }

    document.addEventListener('mousemove', (e) => pushPointer(e.clientX, e.clientY), { passive: true });
    document.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches[0]) {
            pushPointer(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, { passive: true });

    document.addEventListener('pointerdown', (e) => {
        pushPointer(e.clientX, e.clientY);
        spawnRipple(e.clientX, e.clientY, 1.0);
    }, { passive: true });

    const interactiveSelectors = [
        '.about-card',
        '.project-card',
        '.certificate-card',
        '.cert-card',
        '.game-card',
        '.article-card',
        '.timeline-content',
        '.ide-hero-card',
        '.contact-container',
        '.dsa-container',
        '.btn',
        '.hero-identity-wrapper'
    ].join(', ');

    document.addEventListener('mouseover', (e) => {
        if (e.target.closest('#hero-profile-container, .profile-img')) {
            orbHoverTarget = 1.0;
        }
        const bubble = e.target.closest('.idea-bubble');
        if (bubble) {
            const mood = detectIconMood(bubble);
            if (mood) {
                moodColorTarget = mood;
                moodMixTarget = 0.90;
                orbHoverTarget = Math.max(orbHoverTarget, 0.78);
            }
        }
        const target = e.target.closest(interactiveSelectors);
        if (!target || !width || !height) return;

        const isIdentity = target.classList.contains('hero-identity-wrapper');
        if (isIdentity) pulseTarget = Math.max(pulseTarget, 0.80);

        const rect = target.getBoundingClientRect();
        const cx = (rect.left + rect.width * 0.5) / width;
        const cy = 1.0 - ((rect.top + rect.height * 0.5) / height);
        const hw = Math.max(0.03, (rect.width * 0.5) / width);
        const hh = Math.max(0.03, (rect.height * 0.5) / height);

        hoverRectTarget = [cx, cy, hw, hh];
        hoverBoxIntensityTarget = isIdentity ? 1.0 : (target.classList.contains('btn') ? 0.65 : 0.88);
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
        if (e.target.closest('.idea-bubble') && !(e.relatedTarget && e.relatedTarget.closest('.idea-bubble'))) {
            moodMixTarget = 0.0;
        }
        if (e.target.closest('#hero-profile-container, .profile-img, .idea-bubble') &&
            !(e.relatedTarget && e.relatedTarget.closest('#hero-profile-container, .profile-img, .idea-bubble'))) {
            orbHoverTarget = 0.0;
        }
        const target = e.target.closest(interactiveSelectors);
        if (!target) return;
        const toEl = e.relatedTarget ? e.relatedTarget.closest(interactiveSelectors) : null;
        if (!toEl) {
            hoverBoxIntensityTarget = 0.0;
        }
    }, { passive: true });

    document.addEventListener('click', (e) => {
        if (e.target.closest('.ide-run-btn, .preset-btn, #hero-cli-trigger, .hero-brand-link, #theme-toggle-btn')) {
            triggerSweep();
        }
        const audioBtn = e.target.closest('.hud-audio-pill');
        if (audioBtn) {
            setTimeout(() => {
                audioActive = audioBtn.classList.contains('enabled') ? 1.0 : 0.0;
                triggerSweep();
            }, 40);
        }
    }, { passive: true });

    window.addEventListener('scroll', () => {
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        targetScrollNorm = Math.min(1, Math.max(0, window.scrollY / docH));
        measureOrb();
    }, { passive: true });

    const gl = canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: true,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false
    });

    if (gl) {
        initWebGL(gl);
    } else {
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
    }

    function resizeCanvas() {
        width = window.innerWidth || 1;
        height = window.innerHeight || 1;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        if (gl) {
            gl.viewport(0, 0, canvas.width, canvas.height);
        }
        measureOrb();
    }

    function initWebGL(glCtx) {
        const vertSrc = `
            attribute vec2 a_pos;
            void main() {
                gl_Position = vec4(a_pos, 0.0, 1.0);
            }
        `;

        const fragSrc = `
            precision highp float;

            uniform vec2 u_res;
            uniform vec2 u_mouse;
            uniform vec2 u_vel;
            uniform float u_pointerActive;
            uniform float u_time;
            uniform float u_light;
            uniform float u_scroll;
            uniform float u_snake;
            uniform float u_pulse;
            uniform float u_sweepAge;
            uniform float u_audioOn;
            uniform vec4 u_hoverRect;
            uniform float u_hoverIntensity;
            uniform vec4 u_orb;
            uniform float u_orbHover;
            uniform vec3 u_moodColor;
            uniform float u_moodMix;
            uniform vec4 u_ripples[4];
            uniform vec2 u_trail[6];
            uniform float u_trailEnergy;

            float sdBox(vec2 p, vec2 b) {
                float r = min(0.018, min(b.x, b.y) * 0.45);
                vec2 q = abs(p) - (b - vec2(r));
                return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
            }

            float sdSegment(vec2 p, vec2 a, vec2 b) {
                vec2 pa = p - a;
                vec2 ba = b - a;
                float h = clamp(dot(pa, ba) / max(0.00001, dot(ba, ba)), 0.0, 1.0);
                return length(pa - ba * h);
            }

            vec3 prismHue(float x) {
                return 0.5 + 0.5 * cos(6.2831853 * (x + vec3(0.00, 0.33, 0.67)));
            }

            void main() {
                vec2 uv = gl_FragCoord.xy / u_res.xy;
                float aspect = u_res.x / max(1.0, u_res.y);
                float t = u_time;

                // ----------------------------------------------------------
                // 1) Interactive Ripples, Comet Trail & Diagonal Wave Field
                // ----------------------------------------------------------
                vec2 uvInteractive = uv;
                float rippleGlow = 0.0;
                float ripplePrism = 0.0;
                float rippleCrest = 0.0;

                for (int i = 0; i < 4; i++) {
                    vec4 rp = u_ripples[i];
                    if (rp.w > 0.01) {
                        float age = t - rp.z;
                        if (age >= 0.0 && age < 2.2) {
                            vec2 rd = uv - rp.xy;
                            rd.x *= aspect;
                            float rLen = max(0.0001, length(rd));
                            float front = age * 0.56;
                            float ring = exp(-pow((rLen - front) / 0.072, 2.0));
                            float edgeRing = exp(-pow((rLen - front - 0.016) / 0.018, 2.0));
                            float fade = (1.0 - smoothstep(0.0, 2.2, age)) * rp.w;
                            float wave = sin((rLen - front) * 28.0) * ring * fade;
                            uvInteractive += (rd / rLen) * wave * 0.024;
                            rippleGlow += ring * fade * 0.25;
                            ripplePrism += edgeRing * fade * 0.42;
                            rippleCrest += ring * fade;
                        }
                    }
                }

                // Liquid Comet Ribbon (explicit unroll for WebGL1 compatibility)
                vec2 pAspect = vec2(uv.x * aspect, uv.y);
                float cometMask = 0.0;
                vec2 cometWarp = vec2(0.0);
                {
                    vec2 t0 = vec2(u_trail[0].x * aspect, u_trail[0].y);
                    vec2 t1 = vec2(u_trail[1].x * aspect, u_trail[1].y);
                    vec2 t2 = vec2(u_trail[2].x * aspect, u_trail[2].y);
                    vec2 t3 = vec2(u_trail[3].x * aspect, u_trail[3].y);
                    vec2 t4 = vec2(u_trail[4].x * aspect, u_trail[4].y);
                    vec2 t5 = vec2(u_trail[5].x * aspect, u_trail[5].y);

                    float g0 = exp(-pow(sdSegment(pAspect, t0, t1) / 0.068, 2.0)) * 1.00;
                    float g1 = exp(-pow(sdSegment(pAspect, t1, t2) / 0.058, 2.0)) * 0.84;
                    float g2 = exp(-pow(sdSegment(pAspect, t2, t3) / 0.048, 2.0)) * 0.68;
                    float g3 = exp(-pow(sdSegment(pAspect, t3, t4) / 0.038, 2.0)) * 0.52;
                    float g4 = exp(-pow(sdSegment(pAspect, t4, t5) / 0.026, 2.0)) * 0.36;

                    cometMask = max(max(max(g0, g1), max(g2, g3)), g4) * u_trailEnergy;
                    cometWarp = ((t1 - t0) * g0 + (t2 - t1) * g1 + (t3 - t2) * g2 + (t4 - t3) * g3 + (t5 - t4) * g4) * 0.55;
                }

                vec2 md = uvInteractive - u_mouse;
                vec2 mdAspect = vec2(md.x * aspect, md.y);
                float mDist = length(mdAspect);
                float mFalloff = exp(-mDist * mDist * 6.5);
                float velMag = length(u_vel);
                vec2 perp = vec2(-mdAspect.y, mdAspect.x);
                vec2 cursorWarp = (-u_vel * 1.15 + perp * velMag * 1.45 - mdAspect * 0.22) * mFalloff
                                + cometWarp * u_trailEnergy;

                // Action shockwave sweep
                float sweepBand = 0.0;
                if (u_sweepAge >= 0.0 && u_sweepAge < 1.35) {
                    float diagPos = (uv.x * 0.72 + uv.y * 0.28);
                    float sweepFront = u_sweepAge * 1.18 - 0.12;
                    sweepBand = exp(-pow((diagPos - sweepFront) / 0.11, 2.0))
                              * (1.0 - smoothstep(0.0, 1.35, u_sweepAge));
                    uvInteractive += vec2(0.015, 0.010) * sweepBand;
                }

                // ----------------------------------------------------------
                // 2) Organic Flowing Wave Contours Across the Fluid Mesh
                // ----------------------------------------------------------
                vec2 pw = vec2(uvInteractive.x * aspect, uvInteractive.y) + cursorWarp
                        + vec2(0.0, (u_scroll - 0.5) * 0.14);
                float audioBoost = 1.0 + u_audioOn * 0.35 * sin(t * 2.2);

                // Smooth organic diagonal flowing contour field
                float wavePhase = pw.x * 2.6 - pw.y * 2.1
                                + sin(pw.y * 3.8 + t * 0.28 * audioBoost) * 0.42
                                + cos(pw.x * 3.1 - t * 0.22) * 0.36
                                + length(pw - vec2(aspect * 0.5, 0.5)) * 1.8;
                float contourRaw = abs(fract(wavePhase) - 0.5);
                float ambientContour = smoothstep(0.042, 0.008, contourRaw);

                // Ambient contour softly visible everywhere, intensifies inside cursor torch / ripples / trail
                float torchZone = clamp(
                    exp(-mDist * mDist * 8.5) * (0.35 + 0.65 * u_pointerActive) +
                    cometMask * 0.70 +
                    rippleCrest * 0.90 +
                    sweepBand * 0.75,
                    0.0, 1.0
                );
                float contourAlpha = ambientContour * mix(0.055, 0.20, torchZone);

                // Harmonized neon-periwinkle / pink ribbon tint matched to fluid mesh zones
                vec3 periwinkleTone = vec3(0.42, 0.62, 1.00);
                vec3 violetTone     = vec3(0.60, 0.35, 1.00);
                vec3 pinkTone       = vec3(1.00, 0.38, 0.78);
                vec3 contourHue = mix(mix(violetTone, periwinkleTone, uv.y), pinkTone, smoothstep(0.28, 0.78, uv.x));
                if (u_snake > 0.5) contourHue = vec3(0.15, 0.95, 0.55);
                contourHue = mix(contourHue, u_moodColor, u_moodMix * 0.75);

                // ----------------------------------------------------------
                // 3) Hover Nameplate / Card Rounded Prism Plate + Specular
                // ----------------------------------------------------------
                vec2 hbDiff = uv - u_hoverRect.xy;
                hbDiff.x *= aspect;
                vec2 hbSize = vec2(u_hoverRect.z * aspect, u_hoverRect.w);
                float boxSigned = sdBox(hbDiff, hbSize);
                float boxD = max(0.0, boxSigned);

                float hoverPlate = exp(-boxD * boxD * 105.0) * u_hoverIntensity * 0.24;
                float insideMask = smoothstep(0.015, -0.022, boxSigned) * u_hoverIntensity;
                float specBeam = exp(-mDist * mDist * 28.0) * insideMask * 0.22;
                float boxRimBand = exp(-pow(abs(boxSigned - 0.002) / 0.009, 2.0)) * u_hoverIntensity;
                float prismAngle = atan(hbDiff.y, hbDiff.x) * 0.45 + t * 0.22;
                vec3 prismSpec = prismHue(prismAngle + mDist * 0.8);

                // ----------------------------------------------------------
                // 4) Portrait / OFL Orb Solar Eclipse Ring & Mood Halo
                // ----------------------------------------------------------
                float eclipseRing = 0.0;
                float orbMoodGlow = 0.0;
                if (u_orb.w > 0.01) {
                    vec2 od = (uv - u_orb.xy) * vec2(aspect, 1.0);
                    float oLen = length(od);
                    float oRad = u_orb.z;
                    float proximity = exp(-pow(max(0.0, length((u_mouse - u_orb.xy) * vec2(aspect, 1.0)) - oRad * 1.15) / 0.28, 2.0));
                    float ringDist = abs(oLen - oRad * (1.03 + 0.012 * sin(t * 1.6)));
                    float ringProfile = exp(-pow(ringDist / 0.022, 2.0));
                    float eclipseStr = max(u_orbHover, proximity * 0.55) * u_orb.w;
                    eclipseRing = ringProfile * eclipseStr * 0.45;
                    orbMoodGlow = exp(-pow(max(0.0, oLen - oRad * 0.95) / 0.20, 2.0)) * u_moodMix * 0.28;
                }

                // Soft cursor lens + comet ribbon glow
                float cursorLens = exp(-mDist * mDist * 10.5) * (0.12 + min(0.18, velMag * 1.8)) * (0.30 + 0.70 * u_pointerActive);
                float cometGlow = cometMask * 0.22;

                // Combine transparent optical effects in premultiplied RGBA
                vec3 effectRgb = vec3(0.0);
                float effectA = 0.0;

                vec3 lensCol = mix(periwinkleTone, pinkTone, smoothstep(0.3, 0.8, u_mouse.x));
                lensCol = mix(lensCol, u_moodColor, u_moodMix * 0.75);

                float softGlowA = clamp(cursorLens + cometGlow + hoverPlate + specBeam + rippleGlow + sweepBand * 0.22 + orbMoodGlow + u_pulse * 0.08, 0.0, 0.52);
                effectRgb += lensCol * softGlowA;
                effectA = max(effectA, softGlowA);

                float rimA = clamp(boxRimBand * 0.26 + ripplePrism * 0.34 + sweepBand * 0.14, 0.0, 0.55);
                effectRgb += prismSpec * rimA;
                effectA = max(effectA, rimA);

                float ecA = clamp(eclipseRing * 0.52, 0.0, 0.65);
                effectRgb += mix(lensCol, prismSpec, 0.35) * ecA;
                effectA = max(effectA, ecA);

                vec3 cCol = mix(contourHue, contourHue * 0.42, u_light);
                effectRgb += cCol * contourAlpha;
                effectA = clamp(max(effectA, contourAlpha), 0.0, 0.78);

                vec3 outRgb = effectA > 0.0001 ? clamp(effectRgb / max(effectA, 0.001), 0.0, 1.0) : vec3(0.0);
                gl_FragColor = vec4(outRgb * effectA, effectA);
            }
        `;

        function compile(type, src) {
            const sh = glCtx.createShader(type);
            glCtx.shaderSource(sh, src);
            glCtx.compileShader(sh);
            if (!glCtx.getShaderParameter(sh, glCtx.COMPILE_STATUS)) return null;
            return sh;
        }

        const vs = compile(glCtx.VERTEX_SHADER, vertSrc);
        const fs = compile(glCtx.FRAGMENT_SHADER, fragSrc);
        if (!vs || !fs) {
            window.addEventListener('resize', resizeCanvas);
            resizeCanvas();
            return;
        }

        const prog = glCtx.createProgram();
        glCtx.attachShader(prog, vs);
        glCtx.attachShader(prog, fs);
        glCtx.linkProgram(prog);
        if (!glCtx.getProgramParameter(prog, glCtx.LINK_STATUS)) {
            window.addEventListener('resize', resizeCanvas);
            resizeCanvas();
            return;
        }
        glCtx.useProgram(prog);
        glCtx.clearColor(0, 0, 0, 0);

        const buf = glCtx.createBuffer();
        glCtx.bindBuffer(glCtx.ARRAY_BUFFER, buf);
        glCtx.bufferData(glCtx.ARRAY_BUFFER, new Float32Array([
            -1, -1, 1, -1, -1, 1,
            -1, 1, 1, -1, 1, 1
        ]), glCtx.STATIC_DRAW);

        const posLoc = glCtx.getAttribLocation(prog, 'a_pos');
        glCtx.enableVertexAttribArray(posLoc);
        glCtx.vertexAttribPointer(posLoc, 2, glCtx.FLOAT, false, 0, 0);

        const uRes = glCtx.getUniformLocation(prog, 'u_res');
        const uMouse = glCtx.getUniformLocation(prog, 'u_mouse');
        const uVel = glCtx.getUniformLocation(prog, 'u_vel');
        const uPointerActive = glCtx.getUniformLocation(prog, 'u_pointerActive');
        const uTime = glCtx.getUniformLocation(prog, 'u_time');
        const uLight = glCtx.getUniformLocation(prog, 'u_light');
        const uScroll = glCtx.getUniformLocation(prog, 'u_scroll');
        const uSnake = glCtx.getUniformLocation(prog, 'u_snake');
        const uPulse = glCtx.getUniformLocation(prog, 'u_pulse');
        const uSweepAge = glCtx.getUniformLocation(prog, 'u_sweepAge');
        const uAudioOn = glCtx.getUniformLocation(prog, 'u_audioOn');
        const uHoverRect = glCtx.getUniformLocation(prog, 'u_hoverRect');
        const uHoverIntensity = glCtx.getUniformLocation(prog, 'u_hoverIntensity');
        const uOrb = glCtx.getUniformLocation(prog, 'u_orb');
        const uOrbHover = glCtx.getUniformLocation(prog, 'u_orbHover');
        const uMoodColor = glCtx.getUniformLocation(prog, 'u_moodColor');
        const uMoodMix = glCtx.getUniformLocation(prog, 'u_moodMix');
        const uTrailEnergy = glCtx.getUniformLocation(prog, 'u_trailEnergy');

        const uRipples = Array.from({ length: MAX_RIPPLES }, (_, i) => glCtx.getUniformLocation(prog, `u_ripples[${i}]`));
        const uTrail = Array.from({ length: TRAIL_LEN }, (_, i) => glCtx.getUniformLocation(prog, `u_trail[${i}]`));

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
        setTimeout(measureOrb, 350);

        let rafId = null;
        let lastFrameTime = performance.now();

        function drawFrame(now) {
            const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTime) * 0.001));
            lastFrameTime = now;
            const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

            const themeK = 1 - Math.exp(-dt * 14.0);
            const mouseK = 1 - Math.exp(-dt * 11.0);
            const boxK = 1 - Math.exp(-dt * 9.5);
            const velDecay = Math.exp(-dt * 6.5);

            currentLight += (targetLight - currentLight) * themeK;
            if (Math.abs(targetLight - currentLight) < 0.002) currentLight = targetLight;

            currentMouseX += (targetMouseX - currentMouseX) * mouseK;
            currentMouseY += (targetMouseY - currentMouseY) * mouseK;
            currentScrollNorm += (targetScrollNorm - currentScrollNorm) * mouseK;

            // Smooth pointer parallax on layered CSS blurred mesh ribbons
            backdrop.style.setProperty('--mx', `${((currentMouseX - 0.5) * 44).toFixed(1)}px`);
            backdrop.style.setProperty('--my', `${((0.5 - currentMouseY) * 34).toFixed(1)}px`);

            trail[0][0] += (targetMouseX - trail[0][0]) * (1 - Math.exp(-dt * 24.0));
            trail[0][1] += (targetMouseY - trail[0][1]) * (1 - Math.exp(-dt * 24.0));
            for (let i = 1; i < TRAIL_LEN; i++) {
                const segK = 1 - Math.exp(-dt * (20.0 - i * 2.4));
                trail[i][0] += (trail[i - 1][0] - trail[i][0]) * segK;
                trail[i][1] += (trail[i - 1][1] - trail[i][1]) * segK;
            }
            trailEnergy *= Math.exp(-dt * 2.4);

            smoothVelX += (rawVelX - smoothVelX) * mouseK;
            smoothVelY += (rawVelY - smoothVelY) * mouseK;
            rawVelX *= velDecay;
            rawVelY *= velDecay;
            hoverGlowFactor *= Math.exp(-dt * 0.65);

            for (let i = 0; i < 4; i++) {
                hoverRectCurrent[i] += (hoverRectTarget[i] - hoverRectCurrent[i]) * boxK;
            }
            hoverBoxIntensityCurrent += (hoverBoxIntensityTarget - hoverBoxIntensityCurrent) * boxK;

            orbHoverCurrent += (orbHoverTarget - orbHoverCurrent) * boxK;
            moodMixCurrent += (moodMixTarget - moodMixCurrent) * boxK;
            for (let i = 0; i < 3; i++) {
                moodColorCurrent[i] += (moodColorTarget[i] - moodColorCurrent[i]) * boxK;
            }

            pulseCurrent += (pulseTarget - pulseCurrent) * (1 - Math.exp(-dt * 12.0));
            pulseTarget *= Math.exp(-dt * 3.0);

            if (orbCurrent[3] < 0.5) measureOrb();

            glCtx.clear(glCtx.COLOR_BUFFER_BIT);
            glCtx.uniform2f(uRes, canvas.width, canvas.height);
            glCtx.uniform2f(uMouse, currentMouseX, currentMouseY);
            glCtx.uniform2f(uVel, smoothVelX, smoothVelY);
            glCtx.uniform1f(uPointerActive, hoverGlowFactor);
            glCtx.uniform1f(uTime, elapsed);
            glCtx.uniform1f(uLight, currentLight);
            glCtx.uniform1f(uScroll, currentScrollNorm);
            glCtx.uniform1f(uSnake, isSnake ? 1.0 : 0.0);
            glCtx.uniform1f(uPulse, pulseCurrent);
            glCtx.uniform1f(uSweepAge, sweepStartSec < -50 ? 99.0 : Math.max(0.0, elapsed - sweepStartSec));
            glCtx.uniform1f(uAudioOn, audioActive);
            glCtx.uniform4f(uHoverRect, hoverRectCurrent[0], hoverRectCurrent[1], hoverRectCurrent[2], hoverRectCurrent[3]);
            glCtx.uniform1f(uHoverIntensity, hoverBoxIntensityCurrent);
            glCtx.uniform4f(uOrb, orbCurrent[0], orbCurrent[1], orbCurrent[2], orbCurrent[3]);
            glCtx.uniform1f(uOrbHover, orbHoverCurrent);
            glCtx.uniform3f(uMoodColor, moodColorCurrent[0], moodColorCurrent[1], moodColorCurrent[2]);
            glCtx.uniform1f(uMoodMix, moodMixCurrent);
            glCtx.uniform1f(uTrailEnergy, trailEnergy);

            for (let i = 0; i < MAX_RIPPLES; i++) {
                const r = ripples[i];
                glCtx.uniform4f(uRipples[i], r[0], r[1], r[2], r[3]);
            }
            for (let i = 0; i < TRAIL_LEN; i++) {
                glCtx.uniform2f(uTrail[i], trail[i][0], trail[i][1]);
            }

            glCtx.drawArrays(glCtx.TRIANGLES, 0, 6);

            if (!prefersReducedMotion && !document.hidden) {
                rafId = requestAnimationFrame(drawFrame);
            } else {
                rafId = null;
            }
        }

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && !rafId && !prefersReducedMotion) {
                lastFrameTime = performance.now();
                rafId = requestAnimationFrame(drawFrame);
            }
        });

        const origUpdate = window.updateGridTheme;
        window.updateGridTheme = function () {
            origUpdate();
            triggerSweep();
            if (!rafId) {
                currentLight = targetLight;
                drawFrame(performance.now());
            }
        };

        rafId = requestAnimationFrame(drawFrame);
    }
});
