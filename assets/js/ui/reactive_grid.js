/* ==========================================================================
   OPENFRONTIER INTERACTIVE DIFFUSED MESH + FILM GRAIN ENGINE (v2)
   Full-bleed multi-wave sculptural aurora with smooth palette morphing,
   fluid cursor silk drag, click optical refraction ripples, hover card
   backlighting, monogram/run-code pulse, and native-pixel film grain.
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

    const isSnake = window.location.pathname.includes('snake');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
    let currentLight = targetLight;

    let width = window.innerWidth || 1;
    let height = window.innerHeight || 1;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Interactive pointer state + velocity tracking
    let targetMouseX = 0.56;
    let targetMouseY = 0.48;
    let currentMouseX = 0.56;
    let currentMouseY = 0.48;
    let rawVelX = 0.0;
    let rawVelY = 0.0;
    let smoothVelX = 0.0;
    let smoothVelY = 0.0;
    let hoverGlowFactor = 0.0;

    // Hovered card / CTA backlight rectangle in GL UV space: (cx, cy, hw, hh)
    let hoverRectTarget = [0.5, 0.5, 0.12, 0.08];
    let hoverRectCurrent = [0.5, 0.5, 0.12, 0.08];
    let hoverBoxIntensityTarget = 0.0;
    let hoverBoxIntensityCurrent = 0.0;

    // Optical click ripples: vec4(uvX, uvY, startSec, strength)
    const MAX_RIPPLES = 4;
    const ripples = Array.from({ length: MAX_RIPPLES }, () => [-10.0, -10.0, -999.0, 0.0]);
    let rippleWriteIdx = 0;

    // Triggered energy pulse (hero monogram hover, Run Code click, presets)
    let pulseTarget = 0.0;
    let pulseCurrent = 0.0;

    let currentScrollNorm = 0.0;
    let targetScrollNorm = 0.0;

    const startTime = performance.now();
    function nowSec() {
        return prefersReducedMotion ? 0.0 : (performance.now() - startTime) * 0.001;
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
        rawVelX = Math.max(-0.25, Math.min(0.25, rawVelX + dx * 2.2));
        rawVelY = Math.max(-0.25, Math.min(0.25, rawVelY + dy * 2.2));
        targetMouseX = nx;
        targetMouseY = ny;
        hoverGlowFactor = 1.0;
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

    // Card, CTA, and hero interactive element backlighting + pulse triggers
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
        const target = e.target.closest(interactiveSelectors);
        if (!target || !width || !height) return;

        const isIdentity = target.classList.contains('hero-identity-wrapper');
        if (isIdentity) {
            pulseTarget = Math.max(pulseTarget, 0.78);
        }

        const rect = target.getBoundingClientRect();
        const cx = (rect.left + rect.width * 0.5) / width;
        const cy = 1.0 - ((rect.top + rect.height * 0.5) / height);
        const hw = Math.max(0.03, (rect.width * 0.5) / width);
        const hh = Math.max(0.03, (rect.height * 0.5) / height);

        hoverRectTarget = [cx, cy, hw, hh];
        hoverBoxIntensityTarget = isIdentity ? 1.0 : (target.classList.contains('btn') ? 0.68 : 0.92);
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
        const target = e.target.closest(interactiveSelectors);
        if (!target) return;
        const toEl = e.relatedTarget ? e.relatedTarget.closest(interactiveSelectors) : null;
        if (!toEl) {
            hoverBoxIntensityTarget = 0.0;
        }
    }, { passive: true });

    document.addEventListener('click', (e) => {
        if (e.target.closest('.ide-run-btn, .preset-btn, .hero-brand-link, #theme-toggle-btn')) {
            pulseTarget = 1.0;
        }
    }, { passive: true });

    window.addEventListener('scroll', () => {
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        targetScrollNorm = Math.min(1, Math.max(0, window.scrollY / docH));
    }, { passive: true });

    const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false
    });

    if (gl) {
        initWebGL(gl);
    } else {
        init2DFallback();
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
            uniform vec4 u_hoverRect;
            uniform float u_hoverIntensity;
            uniform vec4 u_ripples[4];

            float hash12(vec2 p) {
                vec3 p3 = fract(vec3(p.xyx) * 0.1031);
                p3 += dot(p3, p3.yzx + 33.33);
                return fract((p3.x + p3.y) * p3.z);
            }

            float ribbonField(vec2 p, vec2 c, vec2 sc, float angle, float bend) {
                vec2 q = p - c;
                float ca = cos(angle);
                float sa = sin(angle);
                q = vec2(ca * q.x - sa * q.y, sa * q.x + ca * q.y);
                q.y += bend * q.x * q.x;
                q /= sc;
                return length(q);
            }

            // Rounded box distance for card/button backlighting
            float sdBox(vec2 p, vec2 b) {
                vec2 d = abs(p) - b;
                return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
            }

            void main() {
                vec2 uv = gl_FragCoord.xy / u_res.xy;
                float aspect = u_res.x / max(1.0, u_res.y);
                float t = u_time;

                // ----------------------------------------------------------
                // 1) Interactive Optical Click Ripples + Cursor Silk Swirl
                // ----------------------------------------------------------
                vec2 uvInteractive = uv;
                float rippleGlow = 0.0;

                for (int i = 0; i < 4; i++) {
                    vec4 rp = u_ripples[i];
                    if (rp.w > 0.01) {
                        float age = t - rp.z;
                        if (age >= 0.0 && age < 2.2) {
                            vec2 rd = uv - rp.xy;
                            rd.x *= aspect;
                            float rLen = max(0.0001, length(rd));
                            float front = age * 0.56;
                            float ring = exp(-pow((rLen - front) / 0.075, 2.0));
                            float fade = (1.0 - smoothstep(0.0, 2.2, age)) * rp.w;
                            float wave = sin((rLen - front) * 28.0) * ring * fade;
                            uvInteractive += (rd / rLen) * wave * 0.022;
                            rippleGlow += ring * fade * 0.32;
                        }
                    }
                }

                // Focused fluid curl warp & magnetic wave pull right around cursor
                vec2 md = uvInteractive - u_mouse;
                vec2 mdAspect = vec2(md.x * aspect, md.y);
                float mDist = length(mdAspect);
                float mFalloff = exp(-mDist * mDist * 6.0);
                float velMag = length(u_vel);

                vec2 perp = vec2(-mdAspect.y, mdAspect.x);
                vec2 cursorWarp = (-u_vel * 1.15 + perp * velMag * 1.45 - mdAspect * 0.22) * mFalloff;

                // Aspect-balanced coordinates centered softly across full viewport
                vec2 p;
                if (aspect >= 1.0) {
                    p = vec2((uvInteractive.x - 0.50) * (aspect * 0.66), uvInteractive.y - 0.50);
                } else {
                    p = vec2((uvInteractive.x - 0.50) * aspect * 1.18, (uvInteractive.y - 0.50) * 1.05);
                }

                vec2 breathe = vec2(
                    sin(t * 0.28) * 0.028 + cos(t * 0.17) * 0.018,
                    cos(t * 0.24) * 0.024 + sin(t * 0.15) * 0.014
                );
                float scrShift = (u_scroll - 0.5) * 0.16;

                // Organic domain fluid warp
                vec2 warp = vec2(
                    sin(p.y * 2.1 + t * 0.20 + p.x * 1.2) * 0.065,
                    cos(p.x * 1.9 - t * 0.18 + p.y * 1.1) * 0.055
                );
                vec2 pw = p + warp + cursorWarp + breathe + vec2(0.0, scrShift);

                // ----------------------------------------------------------
                // 2) Full-Bleed Multi-Wave Sculptural Geometry (All Quadrants)
                // ----------------------------------------------------------
                // Wave A: Upper-right to upper-center broad sweeping Cobalt/Orchid/Coral arch
                float dUpper = ribbonField(pw, vec2(0.24, 0.30), vec2(0.76, 0.48), -0.32, -0.22);
                float maskUpper = 1.0 - smoothstep(0.10, 1.16, dUpper);
                float upperCrease = smoothstep(-0.16, 0.22, pw.y - 0.12 - 0.24 * sin(pw.x * 2.1));

                // Wave B: Hero central sculptural S-fold extending generously left behind cards & right behind portrait
                float dLobe = ribbonField(pw, vec2(-0.02, -0.06), vec2(0.70, 0.56), 0.28, 0.15);
                float maskLobe = 1.0 - smoothstep(0.08, 1.15, dLobe);
                float sCurve = (pw.x - 0.02) - 0.17 * sin((pw.y + 0.10) * 2.8) + 0.16 * (pw.y + 0.03);
                float warmSide = 1.0 - smoothstep(-0.12, 0.22, sCurve);
                float seamGlow = exp(-pow(sCurve / 0.13, 2.0));

                // Wave C: Ambient top-left -> bottom-left sweep so left half lives & breathes instead of flat black
                float dLeftSweep = ribbonField(pw, vec2(-0.46, 0.02), vec2(0.62, 0.68), 0.42, -0.18);
                float maskLeftSweep = (1.0 - smoothstep(0.08, 1.18, dLeftSweep));

                // Wave D: Bottom-right warm ember / violet tail tying lower viewport together
                float dBottomTail = ribbonField(pw, vec2(0.42, -0.44), vec2(0.58, 0.44), -0.25, 0.20);
                float maskBottomTail = 1.0 - smoothstep(0.10, 1.12, dBottomTail);

                // Electric violet pocket in the core fold
                float dPocket = ribbonField(pw, vec2(0.12, 0.03), vec2(0.28, 0.30), -0.48, 0.0);
                float maskPocket = 1.0 - smoothstep(0.08, 0.94, dPocket);

                // ----------------------------------------------------------
                // 3) Smooth Multi-Palette Color Cycling (No muddy hue gaps!)
                // ----------------------------------------------------------
                // 4 curated studio palettes blended smoothly with cosine easing (~18s per shift)
                float scrollHueBias = u_scroll * 0.85;
                float phase = mod(t * 0.095 + scrollHueBias, 4.0);
                float seg = floor(phase);
                float f = 0.5 - 0.5 * cos(3.14159265 * fract(phase)); // continuous silky color evolution from t=0

                // Palette colors (0..3)
                // P0: Editorial Reference (Cobalt / Indigo / Orchid / Coral / Honey Amber / Apricot)
                vec3 p0C = vec3(0.235, 0.305, 0.925);
                vec3 p0I = vec3(0.435, 0.280, 0.960);
                vec3 p0O = vec3(0.785, 0.415, 0.905);
                vec3 p0R = vec3(0.910, 0.340, 0.360);
                vec3 p0A = vec3(0.955, 0.755, 0.440);
                vec3 p0P = vec3(0.840, 0.455, 0.245);

                // P1: Aurora Teal & Solar Sand (Deep Sapphire / Teal / Cyber Cyan / Magenta / Champagne Gold)
                vec3 p1C = vec3(0.120, 0.460, 0.890);
                vec3 p1I = vec3(0.110, 0.690, 0.680);
                vec3 p1O = vec3(0.420, 0.440, 0.950);
                vec3 p1R = vec3(0.860, 0.360, 0.640);
                vec3 p1A = vec3(0.935, 0.780, 0.480);
                vec3 p1P = vec3(0.200, 0.780, 0.590);

                // P2: Dusk Magenta & Rose Gold (Royal Indigo / Velvet Plum / Rose Coral / Sunset Peach / Tangerine)
                vec3 p2C = vec3(0.320, 0.220, 0.880);
                vec3 p2I = vec3(0.670, 0.270, 0.880);
                vec3 p2O = vec3(0.945, 0.420, 0.560);
                vec3 p2R = vec3(0.960, 0.520, 0.330);
                vec3 p2A = vec3(0.980, 0.770, 0.480);
                vec3 p2P = vec3(0.780, 0.320, 0.480);

                // P3: Nordic Iris & Emerald Silk (Ocean Cobalt / Iris / Mint Emerald / Warm Rose / Soft Amber)
                vec3 p3C = vec3(0.160, 0.340, 0.880);
                vec3 p3I = vec3(0.380, 0.350, 0.940);
                vec3 p3O = vec3(0.180, 0.740, 0.620);
                vec3 p3R = vec3(0.820, 0.420, 0.780);
                vec3 p3A = vec3(0.920, 0.710, 0.460);
                vec3 p3P = vec3(0.350, 0.620, 0.880);

                vec3 colCobalt = p0C; vec3 colIndigo = p0I; vec3 colOrchid = p0O;
                vec3 colCoral  = p0R; vec3 colAmber  = p0A; vec3 colPeach  = p0P;

                if (seg < 0.5) {
                    colCobalt = mix(p0C, p1C, f); colIndigo = mix(p0I, p1I, f); colOrchid = mix(p0O, p1O, f);
                    colCoral  = mix(p0R, p1R, f); colAmber  = mix(p0A, p1A, f); colPeach  = mix(p0P, p1P, f);
                } else if (seg < 1.5) {
                    colCobalt = mix(p1C, p2C, f); colIndigo = mix(p1I, p2I, f); colOrchid = mix(p1O, p2O, f);
                    colCoral  = mix(p1R, p2R, f); colAmber  = mix(p1A, p2A, f); colPeach  = mix(p1P, p2P, f);
                } else if (seg < 2.5) {
                    colCobalt = mix(p2C, p3C, f); colIndigo = mix(p2I, p3I, f); colOrchid = mix(p2O, p3O, f);
                    colCoral  = mix(p2R, p3R, f); colAmber  = mix(p2A, p3A, f); colPeach  = mix(p2P, p3P, f);
                } else {
                    colCobalt = mix(p3C, p0C, f); colIndigo = mix(p3I, p0I, f); colOrchid = mix(p3O, p0O, f);
                    colCoral  = mix(p3R, p0R, f); colAmber  = mix(p3A, p0A, f); colPeach  = mix(p3P, p0P, f);
                }

                if (u_snake > 0.5) {
                    float sWave = 0.5 + 0.5 * sin(t * 0.35);
                    colCobalt = vec3(0.03, 0.45, 0.28);
                    colIndigo = mix(vec3(0.05, 0.72, 0.42), vec3(0.06, 0.65, 0.72), sWave);
                    colOrchid = vec3(0.10, 0.85, 0.56);
                    colCoral  = vec3(0.04, 0.58, 0.36);
                    colAmber  = mix(vec3(0.28, 0.90, 0.52), vec3(0.20, 0.85, 0.76), sWave);
                    colPeach  = vec3(0.08, 0.64, 0.38);
                }

                // Compose pigments across the sculptural waves
                float coralSweep = smoothstep(-0.02, 0.52, pw.x - 0.08) * (1.0 - smoothstep(0.05, 0.50, pw.y));
                vec3 upperPigment = mix(colOrchid, colCobalt, smoothstep(-0.12, 0.32, pw.y));
                upperPigment = mix(upperPigment, colCoral, clamp(coralSweep * 1.15, 0.0, 1.0));
                upperPigment = mix(upperPigment * 0.92 + colIndigo * 0.08, upperPigment, upperCrease);

                float amberElev = smoothstep(-0.36, 0.22, pw.y - pw.x * 0.25);
                vec3 warmLobe = mix(colPeach, colAmber, amberElev);
                warmLobe = mix(warmLobe, colCoral, 0.42 * seamGlow);

                vec3 coolLobe = mix(colCoral * 0.82 + colOrchid * 0.28, colOrchid, smoothstep(-0.26, 0.26, pw.y + 0.12));
                coolLobe = mix(coolLobe, colIndigo, smoothstep(0.02, 0.34, pw.x) * 0.62);

                vec3 lobePigment = mix(coolLobe, warmLobe, warmSide);
                lobePigment = mix(lobePigment, colIndigo, clamp(maskPocket * 0.76, 0.0, 0.82));

                // Left ambient weave uses calmer Cobalt <-> Indigo <-> muted Amber wash so hero white/dark copy pops
                vec3 leftPigment = mix(colCobalt, colIndigo, smoothstep(-0.25, 0.35, pw.y + 0.1));
                leftPigment = mix(leftPigment, colPeach, smoothstep(0.2, -0.38, pw.y) * 0.55);

                // Bottom-right tail
                vec3 tailPigment = mix(colCoral, colAmber, smoothstep(-0.35, -0.05, pw.y));

                // Weight layers with crisp separation so dark obsidian pockets & vivid gradients stay jewel-rich
                float upperA = pow(maskUpper, 1.18) * 0.96;
                float lobeA  = pow(maskLobe, 1.18) * 0.96;
                float leftA  = pow(maskLeftSweep, 1.35) * 0.36;
                float tailA  = pow(maskBottomTail, 1.25) * 0.52;

                float wSum = upperA + lobeA + leftA + tailA + 0.001;
                vec3 auraColor = (
                    upperPigment * upperA +
                    lobePigment  * lobeA +
                    leftPigment  * leftA +
                    tailPigment  * tailA
                ) / wSum;

                // Boost pigment chroma slightly so overlapping transitions never turn beige-muddy
                float luma = dot(auraColor, vec3(0.299, 0.587, 0.114));
                auraColor = clamp(mix(vec3(luma), auraColor, 1.18), 0.0, 1.0);

                float totalAura = clamp(max(max(upperA, lobeA), max(leftA, tailA)) + 0.06 * (leftA + tailA), 0.0, 1.0);

                // ----------------------------------------------------------
                // 4) Interactive Cursor Lens, Card Backlighting & Ripple
                // ----------------------------------------------------------
                // Focused cursor jewel lens (tight radius, chromatic lift — zero whitewash!)
                float cursorRadius = exp(-mDist * mDist * 9.5);
                vec3 cursorTint = mix(colAmber, colCobalt, 0.45 + 0.35 * sin(t * 0.65));
                float cursorLift = cursorRadius * (0.20 + min(0.24, velMag * 2.2)) * (0.30 + 0.70 * u_pointerActive);

                // Card / button optical backlighting contour (tight framing around hovered card only)
                vec2 hbDiff = uv - u_hoverRect.xy;
                hbDiff.x *= aspect;
                vec2 hbSize = vec2(u_hoverRect.z * aspect, u_hoverRect.w);
                float boxD = max(0.0, sdBox(hbDiff, hbSize));
                float hoverBacklight = exp(-boxD * boxD * 105.0) * u_hoverIntensity * 0.32;

                float globalPulse = u_pulse * (0.12 + 0.16 * totalAura);

                float interactiveGlow = cursorLift + hoverBacklight + rippleGlow + globalPulse;
                auraColor = mix(auraColor, cursorTint, clamp(cursorLift * 1.1 + hoverBacklight * 0.8, 0.0, 0.68));

                // ----------------------------------------------------------
                // 5) Dark Mode & Light Mode Output Mapping (Filmic Tone Curve)
                // ----------------------------------------------------------
                float darkCap = aspect < 1.0 ? 0.44 : 0.52;
                vec3 darkBase = vec3(0.022, 0.024, 0.036); // deep obsidian valleys
                float leftReadabilityGuard = mix(0.58, 1.0, smoothstep(0.16, 0.52, uv.x));
                float darkWeight = (totalAura * darkCap * leftReadabilityGuard) + interactiveGlow * 0.42;
                vec3 darkSilk = darkBase + auraColor * darkWeight;
                // Smooth filmic highlight compression prevents pale washed-out chalk highlights
                darkSilk = darkSilk / (vec3(1.0) + max(vec3(0.0), darkSilk - 0.44) * 0.85);

                // Light Mode: warm alabaster #ececef with vivid flowing gradients & breathable left margin
                vec3 lightBase = vec3(0.925, 0.929, 0.937);
                float lightLeftGuard = mix(0.40, 1.0, smoothstep(0.12, 0.52, uv.x));
                float lightMix = clamp(pow(totalAura, 0.92) * 0.95 * lightLeftGuard + interactiveGlow * 0.26, 0.0, 0.96);
                vec3 lightSilk = mix(lightBase, auraColor, lightMix);
                lightSilk = mix(lightSilk, mix(lightSilk, cursorTint, 0.22), clamp(interactiveGlow * 0.45, 0.0, 0.28));

                vec3 col = mix(darkSilk, lightSilk, u_light);

                // ----------------------------------------------------------
                // 6) Native-Pixel Analog Film Grain (Responds to Ripple/Cursor!)
                // ----------------------------------------------------------
                vec2 px = floor(gl_FragCoord.xy);
                float n1 = hash12(px);
                float n2 = hash12(px * 0.5 + vec2(41.7, 19.3));
                float n3 = hash12(px + vec2(93.1, 71.7));
                float triGrain = ((n1 + n3) - 1.0) * 0.78 + (n2 - 0.5) * 0.22;

                float grainAmp = mix(
                    mix(0.025, 0.058, clamp(totalAura + interactiveGlow * 0.6, 0.0, 1.0)),
                    mix(0.028, 0.072, clamp(totalAura + interactiveGlow * 0.5, 0.0, 1.0)),
                    u_light
                );

                col += vec3(triGrain * grainAmp);
                col = clamp(col, 0.0, 1.0);

                gl_FragColor = vec4(col, 1.0);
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
            init2DFallback();
            return;
        }

        const prog = glCtx.createProgram();
        glCtx.attachShader(prog, vs);
        glCtx.attachShader(prog, fs);
        glCtx.linkProgram(prog);
        if (!glCtx.getProgramParameter(prog, glCtx.LINK_STATUS)) {
            init2DFallback();
            return;
        }
        glCtx.useProgram(prog);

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
        const uHoverRect = glCtx.getUniformLocation(prog, 'u_hoverRect');
        const uHoverIntensity = glCtx.getUniformLocation(prog, 'u_hoverIntensity');
        const uRipples = [
            glCtx.getUniformLocation(prog, 'u_ripples[0]'),
            glCtx.getUniformLocation(prog, 'u_ripples[1]'),
            glCtx.getUniformLocation(prog, 'u_ripples[2]'),
            glCtx.getUniformLocation(prog, 'u_ripples[3]')
        ];

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        let rafId = null;
        let lastFrameTime = performance.now();

        function drawFrame(now) {
            const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTime) * 0.001));
            lastFrameTime = now;
            const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

            const themeK = 1 - Math.exp(-dt * 14.0);
            const mouseK = 1 - Math.exp(-dt * 10.0);
            const boxK = 1 - Math.exp(-dt * 9.0);
            const velDecay = Math.exp(-dt * 6.5);

            currentLight += (targetLight - currentLight) * themeK;
            if (Math.abs(targetLight - currentLight) < 0.002) currentLight = targetLight;

            currentMouseX += (targetMouseX - currentMouseX) * mouseK;
            currentMouseY += (targetMouseY - currentMouseY) * mouseK;
            currentScrollNorm += (targetScrollNorm - currentScrollNorm) * mouseK;

            smoothVelX += (rawVelX - smoothVelX) * mouseK;
            smoothVelY += (rawVelY - smoothVelY) * mouseK;
            rawVelX *= velDecay;
            rawVelY *= velDecay;
            hoverGlowFactor *= Math.exp(-dt * 0.65);

            for (let i = 0; i < 4; i++) {
                hoverRectCurrent[i] += (hoverRectTarget[i] - hoverRectCurrent[i]) * boxK;
            }
            hoverBoxIntensityCurrent += (hoverBoxIntensityTarget - hoverBoxIntensityCurrent) * boxK;

            pulseCurrent += (pulseTarget - pulseCurrent) * (1 - Math.exp(-dt * 12.0));
            pulseTarget *= Math.exp(-dt * 3.0);

            glCtx.uniform2f(uRes, canvas.width, canvas.height);
            glCtx.uniform2f(uMouse, currentMouseX, currentMouseY);
            glCtx.uniform2f(uVel, smoothVelX, smoothVelY);
            glCtx.uniform1f(uPointerActive, hoverGlowFactor);
            glCtx.uniform1f(uTime, elapsed);
            glCtx.uniform1f(uLight, currentLight);
            glCtx.uniform1f(uScroll, currentScrollNorm);
            glCtx.uniform1f(uSnake, isSnake ? 1.0 : 0.0);
            glCtx.uniform1f(uPulse, pulseCurrent);
            glCtx.uniform4f(uHoverRect, hoverRectCurrent[0], hoverRectCurrent[1], hoverRectCurrent[2], hoverRectCurrent[3]);
            glCtx.uniform1f(uHoverIntensity, hoverBoxIntensityCurrent);

            for (let i = 0; i < MAX_RIPPLES; i++) {
                const r = ripples[i];
                glCtx.uniform4f(uRipples[i], r[0], r[1], r[2], r[3]);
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
            pulseTarget = 0.65;
            if (!rafId) {
                currentLight = targetLight;
                drawFrame(performance.now());
            }
        };

        rafId = requestAnimationFrame(drawFrame);
    }

    function init2DFallback() {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const tile = document.createElement('canvas');
        tile.width = 160;
        tile.height = 160;
        const tctx = tile.getContext('2d');
        const img = tctx.createImageData(160, 160);
        for (let i = 0; i < img.data.length; i += 4) {
            const v = Math.floor((Math.random() + Math.random()) * 127.5);
            img.data[i] = v;
            img.data[i + 1] = v;
            img.data[i + 2] = v;
            img.data[i + 3] = 28;
        }
        tctx.putImageData(img, 0, 0);
        const grainPattern = ctx.createPattern(tile, 'repeat');

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        function render2D(now) {
            const w = width;
            const h = height;
            const t = prefersReducedMotion ? 0 : (now - startTime) * 0.0005;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const isLight = targetLight > 0.5;
            ctx.fillStyle = isLight ? '#ececef' : '#06060a';
            ctx.fillRect(0, 0, w, h);

            const scaleAlpha = isLight ? 0.68 : 0.44;
            const hueShift = (Math.sin(t * 0.4) * 0.5 + 0.5);
            const blobs = [
                { x: w * 0.18, y: h * 0.28, r: Math.max(w, h) * 0.46, c1: `rgba(${Math.round(60 + 40 * hueShift)}, 78, 232, ${scaleAlpha * 0.55})`, c2: 'rgba(60, 78, 232, 0)' },
                { x: w * 0.78, y: h * 0.18, r: Math.max(w, h) * 0.50, c1: `rgba(60, 95, 238, ${scaleAlpha})`, c2: 'rgba(60, 95, 238, 0)' },
                { x: w * (0.45 + 0.1 * (targetMouseX - 0.5)), y: h * (0.58 + 0.1 * (0.5 - targetMouseY)), r: Math.max(w, h) * 0.52, c1: `rgba(244, 185, 108, ${scaleAlpha})`, c2: 'rgba(244, 185, 108, 0)' },
                { x: w * 0.85, y: h * 0.72, r: Math.max(w, h) * 0.42, c1: `rgba(227, 88, 125, ${scaleAlpha * 0.9})`, c2: 'rgba(227, 88, 125, 0)' }
            ];

            ctx.globalCompositeOperation = isLight ? 'source-over' : 'screen';
            for (const b of blobs) {
                const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
                g.addColorStop(0, b.c1);
                g.addColorStop(1, b.c2);
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
            }

            if (grainPattern) {
                ctx.globalCompositeOperation = 'overlay';
                ctx.fillStyle = grainPattern;
                ctx.fillRect(0, 0, w, h);
            }
            ctx.globalCompositeOperation = 'source-over';
            if (!prefersReducedMotion && !document.hidden) {
                requestAnimationFrame(render2D);
            }
        }

        window.updateGridTheme = function () {
            targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
            render2D(performance.now());
        };
        requestAnimationFrame(render2D);
    }
});
