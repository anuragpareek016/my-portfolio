/* ==========================================================================
   OPENFRONTIER EDITORIAL DIFFUSED MESH + FILM GRAIN ENGINE
   Sculptural organic aurora gradients with tactile native-pixel film grain.
   GPU WebGL fragment shader with smooth Canvas 2D fallback.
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

    let targetMouseX = 0.60;
    let targetMouseY = 0.48;
    let currentMouseX = 0.60;
    let currentMouseY = 0.48;

    let currentScrollNorm = 0.0;
    let targetScrollNorm = 0.0;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    window.updateGridTheme = function () {
        targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
    };

    const bodyObserver = new MutationObserver(() => {
        targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
    });
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    document.addEventListener('mousemove', (e) => {
        if (!width || !height) return;
        targetMouseX = e.clientX / width;
        targetMouseY = 1.0 - (e.clientY / height);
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
        width = window.innerWidth;
        height = window.innerHeight;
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
            uniform float u_time;
            uniform float u_light;
            uniform float u_scroll;
            uniform float u_snake;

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

            void main() {
                vec2 uv = gl_FragCoord.xy / u_res.xy;
                float aspect = u_res.x / max(1.0, u_res.y);

                vec2 mShift = (u_mouse - vec2(0.60, 0.48)) * vec2(0.055, 0.042);
                float scrShift = (u_scroll - 0.5) * 0.055;

                float t = u_time;
                vec2 breathe = vec2(
                    sin(t * 0.36) * 0.015 + cos(t * 0.21) * 0.009,
                    cos(t * 0.30) * 0.013 + sin(t * 0.17) * 0.008
                );

                // Keep left hero region open & breathable on widescreen while centering cleanly on mobile
                float heroBias = smoothstep(0.85, 1.55, aspect) * 0.07;
                vec2 p;
                if (aspect >= 1.0) {
                    p = vec2((uv.x - (0.53 + heroBias)) * (aspect * 0.72), uv.y - 0.50);
                } else {
                    p = vec2((uv.x - 0.52) * aspect * 1.35, (uv.y - 0.50) * 1.10);
                }

                // Smooth low-frequency organic fluid domain warp
                vec2 warp = vec2(
                    sin(p.y * 2.3 + t * 0.22 + p.x * 1.3) * 0.048,
                    cos(p.x * 2.1 - t * 0.19 + p.y * 1.1) * 0.040
                );
                vec2 pw = p + warp + mShift + breathe + vec2(0.0, scrShift);

                // 1) Upper-right sweeping arch (Cobalt top -> Orchid/Violet -> vivid Coral sweep)
                float dUpper = ribbonField(pw, vec2(0.28, 0.34), vec2(0.46, 0.31), -0.34, -0.30);
                float maskUpper = 1.0 - smoothstep(0.14, 1.08, dUpper);
                // Smooth curved optical edge inside the upper sweep
                float upperCrease = smoothstep(-0.14, 0.20, pw.y - 0.17 - 0.24 * sin((pw.x - 0.02) * 2.4));

                // 2) Hero center-right sculptural curved lobe (Amber Gold -> Copper/Peach -> Orchid/Violet crease)
                float dLobe = ribbonField(pw, vec2(0.03, -0.07), vec2(0.40, 0.38), 0.30, 0.16);
                float maskLobe = 1.0 - smoothstep(0.12, 1.02, dLobe);

                // Signature curved S-fold dividing sunlit amber gold from plum-orchid-violet shadow
                float sCurve = (pw.x - 0.06) - 0.15 * sin((pw.y + 0.10) * 3.0) + 0.15 * (pw.y + 0.04);
                float warmSide = 1.0 - smoothstep(-0.08, 0.19, sCurve);
                float seamGlow = exp(-pow(sCurve / 0.10, 2.0));

                // 3) Luminous electric violet-indigo pocket nestled near fold pinch
                float dPocket = ribbonField(pw, vec2(0.14, 0.03), vec2(0.20, 0.23), -0.52, 0.0);
                float maskPocket = 1.0 - smoothstep(0.08, 0.88, dPocket);

                // Editorial pigment palette matching uploaded reference
                vec3 colCobalt     = vec3(0.235, 0.295, 0.925); // #3c4bec
                vec3 colIndigo     = vec3(0.425, 0.275, 0.960); // #6c46f5
                vec3 colOrchid     = vec3(0.775, 0.420, 0.905); // #c66be7
                vec3 colCoral      = vec3(0.905, 0.335, 0.355); // #e7555b
                vec3 colAmber      = vec3(0.955, 0.760, 0.440); // #f4c270
                vec3 colApricot    = vec3(0.865, 0.485, 0.255); // #dd7c41
                vec3 colDeepCopper = vec3(0.740, 0.355, 0.205); // #bd5a34

                if (u_snake > 0.5) {
                    colCobalt     = vec3(0.03, 0.45, 0.26);
                    colIndigo     = vec3(0.05, 0.68, 0.40);
                    colOrchid     = vec3(0.12, 0.80, 0.56);
                    colCoral      = vec3(0.06, 0.56, 0.34);
                    colAmber      = vec3(0.28, 0.88, 0.50);
                    colApricot    = vec3(0.10, 0.64, 0.38);
                    colDeepCopper = vec3(0.04, 0.32, 0.20);
                }

                // Upper sweep blend
                float coralSweep = smoothstep(0.02, 0.50, pw.x - 0.10) * (1.0 - smoothstep(0.08, 0.48, pw.y));
                vec3 upperPigment = mix(colOrchid, colCobalt, smoothstep(-0.08, 0.32, pw.y));
                upperPigment = mix(upperPigment, colCoral, clamp(coralSweep * 1.18, 0.0, 1.0));
                upperPigment = mix(upperPigment * 0.92 + colIndigo * 0.08, upperPigment, upperCrease);

                // Central sculptural lobe blend
                float amberElevation = smoothstep(-0.32, 0.16, pw.y - pw.x * 0.26);
                vec3 warmLobe = mix(colDeepCopper, colAmber, amberElevation);
                warmLobe = mix(warmLobe, colApricot, 0.38 * (1.0 - amberElevation));
                warmLobe = mix(warmLobe, colCoral, 0.42 * seamGlow);

                vec3 coolLobe = mix(colCoral * 0.82 + colOrchid * 0.28, colOrchid, smoothstep(-0.24, 0.24, pw.y + 0.12));
                coolLobe = mix(coolLobe, colIndigo, smoothstep(0.04, 0.30, pw.x) * 0.58);

                vec3 lobePigment = mix(coolLobe, warmLobe, warmSide);
                lobePigment = mix(lobePigment, colIndigo, clamp(maskPocket * 0.78, 0.0, 0.84));

                // Clean left fade so left-aligned hero typography sits on quiet studio paper/obsidian
                float calmLeftUpper = smoothstep(-0.42, 0.06, pw.x);
                float calmLeftLobe  = smoothstep(-0.56, -0.14, pw.x);

                float upperA = clamp(maskUpper * calmLeftUpper, 0.0, 1.0);
                float lobeA  = clamp(maskLobe  * calmLeftLobe, 0.0, 1.0);

                float totalAura = clamp(max(upperA, lobeA) + min(upperA, lobeA) * 0.22, 0.0, 1.0);
                vec3 auraColor = mix(upperPigment, lobePigment, smoothstep(0.05, 0.85, lobeA / max(0.001, upperA + lobeA)));
                auraColor = mix(auraColor, upperPigment, clamp((upperA - lobeA * 0.65) * 0.85, 0.0, 1.0));

                // Soft cursor highlight sheen
                float mDist = length((uv - u_mouse) * vec2(aspect, 1.0));
                float cursorSheen = exp(-mDist * mDist * 6.5) * 0.09;

                // Dark Mode (deep obsidian + rich luminous aurora silk, readable on mobile & desktop)
                float darkDensity = aspect < 1.0 ? 0.44 : 0.54;
                vec3 darkBase = vec3(0.024, 0.024, 0.036); // #060609
                vec3 darkSilk = darkBase + auraColor * (darkDensity * totalAura + cursorSheen * 0.45);
                darkSilk = mix(darkSilk, auraColor * 0.64, totalAura * 0.18);

                // Light Mode (clean warm-stone #ececef matching uploaded reference canvas)
                vec3 lightBase = vec3(0.925, 0.929, 0.937); // #ececef
                float lightMix = clamp(pow(totalAura, 0.90) * 0.96, 0.0, 0.98);
                vec3 lightSilk = mix(lightBase, auraColor, lightMix);
                lightSilk += vec3(cursorSheen * 0.12) * (0.25 + 0.75 * totalAura);

                vec3 col = mix(darkSilk, lightSilk, u_light);

                // Native-pixel analog film grain (triangular-PDF dithering removes 100% of banding)
                vec2 px = floor(gl_FragCoord.xy);
                float n1 = hash12(px);
                float n2 = hash12(px * 0.5 + vec2(41.7, 19.3));
                float n3 = hash12(px + vec2(93.1, 71.7));
                float triGrain = ((n1 + n3) - 1.0) * 0.78 + (n2 - 0.5) * 0.22;

                float grainStrength = mix(
                    mix(0.022, 0.052, totalAura),
                    mix(0.028, 0.072, totalAura),
                    u_light
                );

                col += vec3(triGrain * grainStrength);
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
        const uTime = glCtx.getUniformLocation(prog, 'u_time');
        const uLight = glCtx.getUniformLocation(prog, 'u_light');
        const uScroll = glCtx.getUniformLocation(prog, 'u_scroll');
        const uSnake = glCtx.getUniformLocation(prog, 'u_snake');

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        let rafId = null;
        const startTime = performance.now();
        let lastFrameTime = startTime;

        function drawFrame(now) {
            const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTime) * 0.001));
            lastFrameTime = now;
            const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

            // Delta-time normalized smoothing (consistent across 120Hz, 60Hz, and low FPS)
            const themeK = 1 - Math.exp(-dt * 14.0);
            const motionK = 1 - Math.exp(-dt * 6.0);

            currentLight += (targetLight - currentLight) * themeK;
            if (Math.abs(targetLight - currentLight) < 0.002) currentLight = targetLight;

            currentMouseX += (targetMouseX - currentMouseX) * motionK;
            currentMouseY += (targetMouseY - currentMouseY) * motionK;
            currentScrollNorm += (targetScrollNorm - currentScrollNorm) * motionK;

            glCtx.uniform2f(uRes, canvas.width, canvas.height);
            glCtx.uniform2f(uMouse, currentMouseX, currentMouseY);
            glCtx.uniform1f(uTime, elapsed);
            glCtx.uniform1f(uLight, currentLight);
            glCtx.uniform1f(uScroll, currentScrollNorm);
            glCtx.uniform1f(uSnake, isSnake ? 1.0 : 0.0);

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

        window.addEventListener('resize', () => {
            resizeCanvas();
            render2D();
        });
        resizeCanvas();

        function render2D() {
            const w = width;
            const h = height;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const isLight = targetLight > 0.5;
            ctx.fillStyle = isLight ? '#ececef' : '#060609';
            ctx.fillRect(0, 0, w, h);

            const scaleAlpha = isLight ? 0.78 : 0.46;
            const blobs = [
                { x: w * 0.78, y: h * 0.14, r: Math.max(w, h) * 0.40, c1: `rgba(60, 75, 236, ${scaleAlpha})`, c2: 'rgba(60, 75, 236, 0)' },
                { x: w * 0.88, y: h * 0.38, r: Math.max(w, h) * 0.35, c1: `rgba(231, 85, 91, ${scaleAlpha * 0.92})`, c2: 'rgba(231, 85, 91, 0)' },
                { x: w * 0.56, y: h * 0.62, r: Math.max(w, h) * 0.38, c1: `rgba(244, 194, 112, ${scaleAlpha})`, c2: 'rgba(244, 194, 112, 0)' },
                { x: w * 0.68, y: h * 0.56, r: Math.max(w, h) * 0.32, c1: `rgba(108, 70, 245, ${scaleAlpha * 0.9})`, c2: 'rgba(108, 70, 245, 0)' }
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
        }

        window.updateGridTheme = function () {
            targetLight = document.body.classList.contains('light-mode') ? 1.0 : 0.0;
            render2D();
        };
        render2D();
    }
});
