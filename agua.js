document.addEventListener('DOMContentLoaded', () => {
    const canvasDemo = document.getElementById('canvasDemoAgua');
    const canvasEstanque = document.getElementById('canvasEstanque');

    const botonesTamano = document.querySelectorAll('.btn_pill');
    const btnDosPiedras = document.getElementById('btnDosPiedras');
    const btnGoteo = document.getElementById('btnGoteo');
    const btnLimpiarAgua = document.getElementById('btnLimpiarAgua');
    const contadorImpactos = document.getElementById('contadorImpactos');

    const elementosRevelar = document.querySelectorAll('.revelar');

    if (!canvasDemo || !canvasEstanque) return;

    const ctxDemo = canvasDemo.getContext('2d');
    const ctxEstanque = canvasEstanque.getContext('2d');

    const TAMANOS = {
        chica:   { intensidad: 0.65, velocidad: 95,  anillos: 4, grosor: 2.0 },
        mediana: { intensidad: 1.0,  velocidad: 115, anillos: 5, grosor: 2.8 },
        grande:  { intensidad: 1.45, velocidad: 135, anillos: 6, grosor: 3.6 }
    };

    let tamanoActual = 'chica';
    let ondas = [];
    let totalPiedras = 0;
    let goteoActivo = false;
    let intervaloGoteo = null;
    let tiempoDemo = 0;

    // Revelado al hacer scroll
    const observador = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observador.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12 }
    );
    elementosRevelar.forEach((el) => observador.observe(el));

    function ajustarCanvas(canvas, ctx) {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function redimensionarTodo() {
        ajustarCanvas(canvasDemo, ctxDemo);
        ajustarCanvas(canvasEstanque, ctxEstanque);
    }

    function actualizarContador() {
        if (contadorImpactos) {
            contadorImpactos.innerHTML =
                `Piedras lanzadas: <strong>${totalPiedras}</strong> · Observa dónde chocan los anillos de distintas fuentes.`;
        }
    }

    function lanzarPiedra(x, y, claveTamano = tamanoActual) {
        const cfg = TAMANOS[claveTamano] || TAMANOS.mediana;
        ondas.push({
            x,
            y,
            radio: 4,
            velocidad: cfg.velocidad,
            intensidad: cfg.intensidad,
            anillos: cfg.anillos,
            grosor: cfg.grosor,
            alfa: 0.9
        });
        totalPiedras += 1;
        actualizarContador();
    }

    function dibujarDemoAgua() {
        const w = canvasDemo.clientWidth;
        const h = canvasDemo.clientHeight;
        ctxDemo.clearRect(0, 0, w, h);

        // Centro de impacto periódico en el visor demo
        const cx = w * 0.5;
        const cy = h * 0.5;
        const periodo = 2.2;
        const tCiclo = tiempoDemo % periodo;
        const radioBase = tCiclo * 85;
        const atenuacion = Math.max(0, 1 - tCiclo / periodo);

        ctxDemo.save();
        for (let i = 0; i < 4; i++) {
            const r = radioBase - i * 24;
            if (r > 2) {
                const alpha = atenuacion * (1 - i * 0.2);
                ctxDemo.strokeStyle = i % 2 === 0
                    ? `rgba(208, 97, 54, ${alpha.toFixed(2)})`
                    : `rgba(59, 122, 140, ${(alpha * 0.85).toFixed(2)})`;
                ctxDemo.lineWidth = Math.max(1.5, 3 - i * 0.4);
                ctxDemo.beginPath();
                ctxDemo.arc(cx, cy, r, 0, Math.PI * 2);
                ctxDemo.stroke();
            }
        }

        // Punto de impacto inicial
        ctxDemo.fillStyle = '#503a2c';
        ctxDemo.beginPath();
        ctxDemo.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctxDemo.fill();
        ctxDemo.restore();
    }

    function actualizarYDibujarEstanque(dtSeg) {
        const w = canvasEstanque.clientWidth;
        const h = canvasEstanque.clientHeight;
        ctxEstanque.clearRect(0, 0, w, h);

        // Retícula sutil para apreciar la expansión radial
        ctxEstanque.save();
        ctxEstanque.strokeStyle = 'rgba(80, 58, 44, 0.06)';
        ctxEstanque.lineWidth = 1;
        for (let x = w / 8; x < w; x += w / 8) {
            ctxEstanque.beginPath();
            ctxEstanque.moveTo(x, 0);
            ctxEstanque.lineTo(x, h);
            ctxEstanque.stroke();
        }
        for (let y = h / 6; y < h; y += h / 6) {
            ctxEstanque.beginPath();
            ctxEstanque.moveTo(0, y);
            ctxEstanque.lineTo(w, y);
            ctxEstanque.stroke();
        }
        ctxEstanque.restore();

        const radioMax = Math.hypot(w, h) * 0.72;

        for (let i = ondas.length - 1; i >= 0; i--) {
            const o = ondas[i];
            o.radio += o.velocidad * dtSeg;
            o.alfa -= dtSeg * 0.24;

            if (o.alfa <= 0.02 || o.radio > radioMax) {
                ondas.splice(i, 1);
                continue;
            }

            ctxEstanque.save();
            for (let k = 0; k < o.anillos; k++) {
                const rAnillo = o.radio - k * 22;
                if (rAnillo > 2) {
                    // La energía se reparte al crecer el radio: decae suavemente
                    const factorRadial = Math.max(0.15, 1 / (1 + rAnillo * 0.0022));
                    const alphaFinal = Math.max(0, o.alfa * factorRadial * (1 - k * 0.14));

                    ctxEstanque.strokeStyle = k % 2 === 0
                        ? `rgba(208, 97, 54, ${alphaFinal.toFixed(3)})`
                        : `rgba(59, 122, 140, ${(alphaFinal * 0.8).toFixed(3)})`;
                    ctxEstanque.lineWidth = Math.max(1.2, o.grosor * factorRadial * o.intensidad);
                    ctxEstanque.beginPath();
                    ctxEstanque.arc(o.x, o.y, rAnillo, 0, Math.PI * 2);
                    ctxEstanque.stroke();
                }
            }

            // Destello breve en el punto donde cayó la piedra
            if (o.radio < 24) {
                ctxEstanque.fillStyle = `rgba(80, 58, 44, ${Math.max(0, 1 - o.radio / 24)})`;
                ctxEstanque.beginPath();
                ctxEstanque.arc(o.x, o.y, Math.max(2, 6 * o.intensidad - o.radio * 0.15), 0, Math.PI * 2);
                ctxEstanque.fill();
            }
            ctxEstanque.restore();
        }
    }

    let ultimoMs = performance.now();
    function loop(ahoraMs) {
        const dtSeg = Math.min(0.05, (ahoraMs - ultimoMs) / 1000);
        ultimoMs = ahoraMs;
        tiempoDemo += dtSeg;

        dibujarDemoAgua();
        actualizarYDibujarEstanque(dtSeg);

        requestAnimationFrame(loop);
    }

    // Selección de tamaño de piedra
    botonesTamano.forEach((btn) => {
        btn.addEventListener('click', () => {
            tamanoActual = btn.dataset.tamano;
            botonesTamano.forEach((b) => b.classList.toggle('activo', b === btn));
        });
    });

    // Lanzar piedra al hacer clic / tocar el estanque
    canvasEstanque.addEventListener('pointerdown', (e) => {
        const rect = canvasEstanque.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        lanzarPiedra(x, y, tamanoActual);
    });

    // Lanzar dos piedras separadas para ver el cruce de frentes circulares
    btnDosPiedras.addEventListener('click', () => {
        const w = canvasEstanque.clientWidth;
        const h = canvasEstanque.clientHeight;
        lanzarPiedra(w * 0.34, h * 0.5, tamanoActual);
        lanzarPiedra(w * 0.66, h * 0.5, tamanoActual);
    });

    // Alternar goteo continuo
    btnGoteo.addEventListener('click', () => {
        goteoActivo = !goteoActivo;
        btnGoteo.textContent = goteoActivo ? 'Goteo continuo: ON' : 'Goteo continuo: OFF';
        btnGoteo.classList.toggle('activo_goteo', goteoActivo);

        if (goteoActivo) {
            intervaloGoteo = setInterval(() => {
                const w = canvasEstanque.clientWidth;
                const h = canvasEstanque.clientHeight;
                const x = w * (0.2 + Math.random() * 0.6);
                const y = h * (0.2 + Math.random() * 0.6);
                lanzarPiedra(x, y, tamanoActual);
            }, 950);
        } else if (intervaloGoteo) {
            clearInterval(intervaloGoteo);
            intervaloGoteo = null;
        }
    });

    btnLimpiarAgua.addEventListener('click', () => {
        ondas = [];
    });

    redimensionarTodo();
    window.addEventListener('resize', redimensionarTodo);
    requestAnimationFrame(loop);
});