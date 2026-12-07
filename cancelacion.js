document.addEventListener('DOMContentLoaded', () => {
    const canvasDemo = document.getElementById('canvasDemoANC');
    const canvasJuego = document.getElementById('canvasJuego');

    const botonesReto = document.querySelectorAll('.btn_pill');
    const etiquetaReto = document.getElementById('etiquetaReto');
    const instruccionReto = document.getElementById('instruccionReto');

    const propAmp = document.getElementById('propAmp');
    const propFreq = document.getElementById('propFreq');
    const propFase = document.getElementById('propFase');

    const sliderAmp = document.getElementById('sliderAmp');
    const sliderFreq = document.getElementById('sliderFreq');
    const sliderFase = document.getElementById('sliderFase');

    const valAmpJugador = document.getElementById('valAmpJugador');
    const valFreqJugador = document.getElementById('valFreqJugador');
    const valFaseJugador = document.getElementById('valFaseJugador');

    const btnInvertirFase = document.getElementById('btnInvertirFase');
    const btnIgualarRuido = document.getElementById('btnIgualarRuido');

    const etiquetaMedidor = document.getElementById('etiquetaMedidor');
    const porcentajeResultado = document.getElementById('porcentajeResultado');
    const rellenoBarra = document.getElementById('rellenoBarra');
    const feedbackJuego = document.getElementById('feedbackJuego');

    const elementosRevelar = document.querySelectorAll('.revelar');

    if (!canvasDemo || !canvasJuego) return;

    const ctxDemo = canvasDemo.getContext('2d');
    const ctxJuego = canvasJuego.getContext('2d');

    const RETOS = [
        {
            etiqueta: 'Reto 1 de 3 · Cancelación total',
            instruccion: 'Iguala amplitud y frecuencia del ruido y desfase tu onda en 180° para anularlo.',
            modo: 'cancelar',
            ruido: { amp: 65, freq: 2, faseDeg: 0 },
            inicialJugador: { amp: 45, freq: 2, faseDeg: 0 }
        },
        {
            etiqueta: 'Reto 2 de 3 · Interferencia constructiva',
            instruccion: 'Pon tu onda en fase (0° de diferencia) y súbele amplitud para reforzar el pico.',
            modo: 'amplificar',
            ruido: { amp: 45, freq: 2.5, faseDeg: 45 },
            inicialJugador: { amp: 25, freq: 1.5, faseDeg: 180 }
        },
        {
            etiqueta: 'Reto 3 de 3 · Ruido con desfase inicial',
            instruccion: 'El ruido ya empieza desfasado a 90°. Calcula el desfase opuesto exacto para silenciarlo.',
            modo: 'cancelar',
            ruido: { amp: 70, freq: 3, faseDeg: 90 },
            inicialJugador: { amp: 50, freq: 2, faseDeg: 0 }
        }
    ];

    let retoActual = 0;
    let faseAnimacion = 0;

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
        ajustarCanvas(canvasJuego, ctxJuego);
    }

    function degToRad(deg) {
        return (deg * Math.PI) / 180;
    }

    function cargarReto(indice) {
        retoActual = indice;
        const reto = RETOS[retoActual];

        botonesReto.forEach((btn, i) => {
            btn.classList.toggle('activo', i === retoActual);
        });

        etiquetaReto.textContent = reto.etiqueta;
        instruccionReto.textContent = reto.instruccion;

        propAmp.textContent = `${reto.ruido.amp}%`;
        propFreq.textContent = `${reto.ruido.freq} ciclos`;
        propFase.textContent = `${reto.ruido.faseDeg}°`;

        sliderAmp.value = reto.inicialJugador.amp;
        sliderFreq.value = reto.inicialJugador.freq;
        sliderFase.value = reto.inicialJugador.faseDeg;

        actualizarEtiquetasControles();
        evaluarSuperposicion();
    }

    function actualizarEtiquetasControles() {
        valAmpJugador.textContent = `${sliderAmp.value}%`;
        valFreqJugador.textContent = `${Number(sliderFreq.value).toFixed(1)} ciclos`;
        valFaseJugador.textContent = `${sliderFase.value}°`;
    }

    function evaluarSuperposicion() {
        const reto = RETOS[retoActual];
        const ampR = reto.ruido.amp;
        const freqR = reto.ruido.freq;
        const faseR = reto.ruido.faseDeg;

        const ampJ = Number(sliderAmp.value);
        const freqJ = Number(sliderFreq.value);
        const faseJ = Number(sliderFase.value);

        // Muestreamos la suma de ambas ondas a lo largo de la pantalla para medir energía resultante
        const muestras = 180;
        let energiaRuido = 0;
        let energiaResultante = 0;

        for (let i = 0; i < muestras; i++) {
            const tNorm = i / muestras;
            const yR = ampR * Math.sin(Math.PI * 2 * freqR * tNorm - degToRad(faseR));
            const yJ = ampJ * Math.sin(Math.PI * 2 * freqJ * tNorm - degToRad(faseJ));
            const yTot = yR + yJ;

            energiaRuido += yR * yR;
            energiaResultante += yTot * yTot;
        }

        const ratioEnergia = energiaRuido > 0 ? energiaResultante / energiaRuido : 0;

        if (reto.modo === 'amplificar') {
            etiquetaMedidor.textContent = 'Amplificación de onda';
            // Relación respecto a la energía original del ruido (100% = igual, > 100% = reforzada)
            const porcentajeAmpl = Math.round(ratioEnergia * 100);
            const barraPct = Math.max(0, Math.min(100, porcentajeAmpl / 2));

            porcentajeResultado.textContent = `${porcentajeAmpl}%`;
            rellenoBarra.style.width = `${barraPct}%`;
            rellenoBarra.style.backgroundColor = porcentajeAmpl >= 175 ? '#8cae7c' : '#d06136';

            if (porcentajeAmpl >= 175) {
                feedbackJuego.textContent =
                    '¡Interferencia constructiva lograda! Ambas ondas suman sus crestas y valles y multiplican la amplitud.';
            } else if (porcentajeAmpl > 100) {
                feedbackJuego.textContent =
                    'La onda ya está creciendo; ajusta mejor la frecuencia y el desfase para que coincidan en todo el tramo.';
            } else {
                feedbackJuego.textContent =
                    'Por ahora se restan o chocan fuera de fase. Busca que suban y bajen al mismo tiempo.';
            }
            return;
        }

        // Modo cancelación
        etiquetaMedidor.textContent = 'Cancelación de ruido';
        const cancelacionPct = Math.max(0, Math.min(100, Math.round((1 - ratioEnergia) * 100)));

        porcentajeResultado.textContent = `${cancelacionPct}%`;
        rellenoBarra.style.width = `${cancelacionPct}%`;

        if (cancelacionPct >= 95) {
            rellenoBarra.style.backgroundColor = '#8cae7c';
            feedbackJuego.textContent =
                '¡Silencio casi total! Tu onda es prácticamente la opuesta exacta del ruido y la resultante se aplana.';
        } else if (cancelacionPct >= 55) {
            rellenoBarra.style.backgroundColor = '#d06136';
            feedbackJuego.textContent =
                'Buen avance: hay interferencia destructiva parcial, pero aún queda un residuo por anular.';
        } else {
            rellenoBarra.style.backgroundColor = '#604735';
            feedbackJuego.textContent =
                'Las ondas aún no se cancelan bien: revisa que la frecuencia coincida y que el desfase sea opuesto (180°).';
        }
    }

    function dibujarCurva(ctx, w, centroY, escalaAmp, ciclos, faseRad, color, grosor, punteada = false) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = grosor;
        ctx.lineCap = 'round';
        if (punteada) ctx.setLineDash([6, 5]);

        const k = (Math.PI * 2 * ciclos) / w;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
            const y = centroY - escalaAmp * Math.sin(k * x - faseRad);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
    }

    function dibujarDemoANC() {
        const w = canvasDemo.clientWidth;
        const h = canvasDemo.clientHeight;
        const centroY = h * 0.5;
        const amp = h * 0.2;
        const ciclos = 2.5;
        const k = (Math.PI * 2 * ciclos) / w;

        ctxDemo.clearRect(0, 0, w, h);

        // Eje central
        ctxDemo.save();
        ctxDemo.strokeStyle = 'rgba(80, 58, 44, 0.25)';
        ctxDemo.setLineDash([5, 5]);
        ctxDemo.beginPath();
        ctxDemo.moveTo(0, centroY);
        ctxDemo.lineTo(w, centroY);
        ctxDemo.stroke();
        ctxDemo.restore();

        // Onda de ruido (terracota)
        dibujarCurva(ctxDemo, w, centroY, amp, ciclos, faseAnimacion, '#d06136', 2.4, true);

        // Onda anti-ruido desfasada 180° (azul petróleo / pizarra)
        dibujarCurva(ctxDemo, w, centroY, amp, ciclos, faseAnimacion + Math.PI, '#3b7a8c', 2.4, true);

        // Onda resultante (suma = 0 idealmente, con ligera oscilación residual para mostrar el efecto vivo)
        const residual = Math.sin(faseAnimacion * 0.7) * (h * 0.035);
        ctxDemo.save();
        ctxDemo.strokeStyle = '#6f965e';
        ctxDemo.lineWidth = 3.5;
        ctxDemo.beginPath();
        for (let x = 0; x <= w; x += 3) {
            const y = centroY - residual * Math.sin(k * x - faseAnimacion);
            if (x === 0) ctxDemo.moveTo(x, y);
            else ctxDemo.lineTo(x, y);
        }
        ctxDemo.stroke();
        ctxDemo.restore();
    }

    function dibujarJuego() {
        const w = canvasJuego.clientWidth;
        const h = canvasJuego.clientHeight;
        const centroY = h * 0.52;
        const maxAmpPx = h * 0.22;

        const reto = RETOS[retoActual];
        const ampR = (reto.ruido.amp / 100) * maxAmpPx;
        const freqR = reto.ruido.freq;
        const faseR = degToRad(reto.ruido.faseDeg);

        const ampJ = (Number(sliderAmp.value) / 100) * maxAmpPx;
        const freqJ = Number(sliderFreq.value);
        const faseJ = degToRad(Number(sliderFase.value));

        ctxJuego.clearRect(0, 0, w, h);

        // Línea de equilibrio
        ctxJuego.save();
        ctxJuego.strokeStyle = 'rgba(80, 58, 44, 0.28)';
        ctxJuego.setLineDash([6, 6]);
        ctxJuego.beginPath();
        ctxJuego.moveTo(0, centroY);
        ctxJuego.lineTo(w, centroY);
        ctxJuego.stroke();
        ctxJuego.restore();

        // 1. Onda de ruido (punteada terracota)
        dibujarCurva(ctxJuego, w, centroY, ampR, freqR, faseAnimacion - faseR, 'rgba(208, 97, 54, 0.55)', 2, true);

        // 2. Tu onda (punteada azul/café)
        dibujarCurva(ctxJuego, w, centroY, ampJ, freqJ, faseAnimacion - faseJ, 'rgba(59, 122, 140, 0.65)', 2, true);

        // 3. Onda resultante al atravesarse (línea sólida gruesa)
        const kR = (Math.PI * 2 * freqR) / w;
        const kJ = (Math.PI * 2 * freqJ) / w;

        ctxJuego.save();
        ctxJuego.strokeStyle = '#503a2c';
        ctxJuego.lineWidth = 3.5;
        ctxJuego.lineCap = 'round';
        ctxJuego.beginPath();
        for (let x = 0; x <= w; x += 2) {
            const yR = ampR * Math.sin(kR * x - (faseAnimacion - faseR));
            const yJ = ampJ * Math.sin(kJ * x - (faseAnimacion - faseJ));
            const yRes = centroY - (yR + yJ);
            if (x === 0) ctxJuego.moveTo(x, yRes);
            else ctxJuego.lineTo(x, yRes);
        }
        ctxJuego.stroke();
        ctxJuego.restore();
    }

    function loop() {
        dibujarDemoANC();
        dibujarJuego();
        faseAnimacion += 0.035;
        requestAnimationFrame(loop);
    }

    botonesReto.forEach((btn) => {
        btn.addEventListener('click', () => cargarReto(Number(btn.dataset.reto)));
    });

    [sliderAmp, sliderFreq, sliderFase].forEach((slider) => {
        slider.addEventListener('input', () => {
            actualizarEtiquetasControles();
            evaluarSuperposicion();
        });
    });

    btnInvertirFase.addEventListener('click', () => {
        const nuevaFase = (Number(sliderFase.value) + 180) % 360;
        sliderFase.value = nuevaFase;
        actualizarEtiquetasControles();
        evaluarSuperposicion();
    });

    btnIgualarRuido.addEventListener('click', () => {
        const ruido = RETOS[retoActual].ruido;
        sliderAmp.value = ruido.amp;
        sliderFreq.value = ruido.freq;
        sliderFase.value = ruido.faseDeg;
        actualizarEtiquetasControles();
        evaluarSuperposicion();
    });

    redimensionarTodo();
    cargarReto(0);
    window.addEventListener('resize', redimensionarTodo);
    requestAnimationFrame(loop);
});