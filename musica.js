document.addEventListener('DOMContentLoaded', () => {
    const canvasOctava = document.getElementById('canvasOctavaDemo');
    const canvasJuego = document.getElementById('canvasJuegoNotas');

    const btnEscucharObjetivo = document.getElementById('btnEscucharObjetivo');
    const btnNuevaNota = document.getElementById('btnNuevaNota');
    const btnEscucharTuya = document.getElementById('btnEscucharTuya');
    const btnEvaluarNota = document.getElementById('btnEvaluarNota');

    const nombreNotaObjetivo = document.getElementById('nombreNotaObjetivo');
    const freqNotaObjetivo = document.getElementById('freqNotaObjetivo');
    const pistaObjetivo = document.getElementById('pistaObjetivo');

    const sliderFreq = document.getElementById('sliderFreq');
    const valFreqActual = document.getElementById('valFreqActual');

    const btnMenos1Hz = document.getElementById('btnMenos1Hz');
    const btnMas1Hz = document.getElementById('btnMas1Hz');
    const btnOctavaAbajo = document.getElementById('btnOctavaAbajo');
    const btnOctavaArriba = document.getElementById('btnOctavaArriba');

    const botonesOnda = document.querySelectorAll('.btn_onda');
    const notaDetectada = document.getElementById('notaDetectada');
    const precisionBadge = document.getElementById('precisionBadge');
    const mensajeResultado = document.getElementById('mensajeResultado');

    const elementosRevelar = document.querySelectorAll('.revelar');

    if (!canvasOctava || !canvasJuego) return;

    const ctxOctava = canvasOctava.getContext('2d');
    const ctxJuego = canvasJuego.getContext('2d');

    const NOTAS_OBJETIVO = [
        { nombre: 'Do 4 (C4)',  freq: 261.63, pista: 'Octava 4 · Nota base del piano, sonido cálido y medio.' },
        { nombre: 'Re 4 (D4)',  freq: 293.66, pista: 'Octava 4 · Un tono arriba de Do 4.' },
        { nombre: 'Mi 4 (E4)',  freq: 329.63, pista: 'Octava 4 · Justo a mitad de camino entre Do 4 y Sol 4.' },
        { nombre: 'Sol 4 (G4)', freq: 392.00, pista: 'Octava 4 · Brillante y clara, por encima de 350 Hz.' },
        { nombre: 'La 4 (A4)',  freq: 440.00, pista: 'Octava 4 · El clásico La de afinación de orquesta.' },
        { nombre: 'Si 4 (B4)',  freq: 493.88, pista: 'Octava 4 · Cerca del límite superior de la octava 4.' },
        { nombre: 'Do 5 (C5)',  freq: 523.25, pista: 'Octava 5 · El doble de frecuencia que Do 4 (261.63 Hz).' },
        { nombre: 'La 3 (A3)',  freq: 220.00, pista: 'Octava 3 · La mitad de frecuencia que La 4 (440 Hz).' }
    ];

    const NOMBRES_CROMATICOS = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

    let objetivoActual = NOTAS_OBJETIVO[4]; 
    let formaOnda = 'sine';
    let fase = 0;
    let audioCtx = null;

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
        ajustarCanvas(canvasOctava, ctxOctava);
        ajustarCanvas(canvasJuego, ctxJuego);
    }

    function analizarFrecuenciaMusical(freq) {
        const midiFloat = 69 + 12 * Math.log2(freq / 440);
        const midiRedondeado = Math.round(midiFloat);
        const cents = Math.round((midiFloat - midiRedondeado) * 100);

        const indiceNota = ((midiRedondeado % 12) + 12) % 12;
        const octava = Math.floor(midiRedondeado / 12) - 1;
        const nombreNota = `${NOMBRES_CROMATICOS[indiceNota]} ${octava}`;

        return { nombreNota, cents, midiFloat };
    }

    function reproducirTono(frecuencia, tipo = 'sine', duracionSeg = 0.65) {
        try {
            if (!audioCtx) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                audioCtx = new AudioContextClass();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const osc = audioCtx.createOscillator();
            const ganancia = audioCtx.createGain();

            osc.type = tipo;
            osc.frequency.setValueAtTime(frecuencia, audioCtx.currentTime);

            const ahora = audioCtx.currentTime;
            ganancia.gain.setValueAtTime(0.001, ahora);
            ganancia.gain.exponentialRampToValueAtTime(0.16, ahora + 0.03);
            ganancia.gain.exponentialRampToValueAtTime(0.0008, ahora + duracionSeg);

            osc.connect(ganancia);
            ganancia.connect(audioCtx.destination);

            osc.start(ahora);
            osc.stop(ahora + duracionSeg + 0.02);
        } catch (err) {
            console.warn('Audio no disponible en este contexto:', err);
        }
    }

    function establecerFrecuenciaJugador(nuevaFreq) {
        const clamped = Math.max(130, Math.min(880, Number(nuevaFreq.toFixed(1))));
        sliderFreq.value = clamped;
        valFreqActual.textContent = `${clamped.toFixed(1)} Hz`;
    }

    function seleccionarNuevaNota() {
        const candidatos = NOTAS_OBJETIVO.filter((n) => n.nombre !== objetivoActual.nombre);
        objetivoActual = candidatos[Math.floor(Math.random() * candidatos.length)];

        nombreNotaObjetivo.textContent = objetivoActual.nombre;
        freqNotaObjetivo.textContent = `${objetivoActual.freq.toFixed(1)} Hz`;
        pistaObjetivo.textContent = objetivoActual.pista;

        precisionBadge.textContent = 'Sin evaluar';
        precisionBadge.className = 'badge_precision';
        mensajeResultado.innerHTML =
            'Escucha la nueva nota objetivo, ajusta tu frecuencia y pulsa <strong>Evaluar nota</strong>.';
    }

    function evaluarIntento() {
        const freqJugador = Number(sliderFreq.value);
        const infoJugador = analizarFrecuenciaMusical(freqJugador);

        const diferenciaSemitonos = Math.abs(12 * Math.log2(freqJugador / objetivoActual.freq));
        const diferenciaCents = Math.round(diferenciaSemitonos * 100);

        const signoCents = infoJugador.cents > 0 ? `+${infoJugador.cents}` : `${infoJugador.cents}`;
        notaDetectada.textContent = `${infoJugador.nombreNota} (${signoCents} cents)`;

        if (diferenciaCents <= 12) {
            precisionBadge.textContent = `Al toque mi rey (${diferenciaCents} cents)`;
            precisionBadge.className = 'badge_precision excelente';
            mensajeResultado.textContent = `Excelente oído y puntería: quedaste a ${freqJugador.toFixed(1)} Hz frente a los ${objetivoActual.freq.toFixed(1)} Hz de ${objetivoActual.nombre}.`;
        } else if (diferenciaCents <= 45) {
            precisionBadge.textContent = `Muy cerca (${diferenciaCents} cents)`;
            precisionBadge.className = 'badge_precision cerca';
            mensajeResultado.textContent = `Estás pegado a la nota (${infoJugador.nombreNota}). Ajusta un poco más fino para atinarle a los ${objetivoActual.freq.toFixed(1)} Hz.`;
        } else if (Math.abs(diferenciaSemitonos - 12) < 0.4) {
            precisionBadge.textContent = 'Ta bien la nota pero no la 1 octava';
            precisionBadge.className = 'badge_precision cerca';
            mensajeResultado.textContent = `Acertaste el nombre de la nota, pero caíste una octava lejos.`;
        } else {
            precisionBadge.textContent = `Desviación: ${diferenciaCents} cents limpiate el oido padrino`;
            precisionBadge.className = 'badge_precision';
            const direccion = freqJugador < objetivoActual.freq ? 'más grave (sube Hz)' : 'más aguda (baja Hz)';
            mensajeResultado.textContent = `Tu onda suena ${direccion}. Objetivo: ${objetivoActual.nombre} (${objetivoActual.freq.toFixed(1)} Hz).`;
        }
    }

    function valorFormaOnda(tipo, angulo) {
        const norm = (((angulo / (Math.PI * 2)) % 1) + 1) % 1;
        if (tipo === 'triangle') {
            return 1 - 4 * Math.abs(Math.round(norm - 0.25) - (norm - 0.25));
        }
        if (tipo === 'sawtooth') {
            return 2 * norm - 1;
        }
        return Math.sin(angulo);
    }

    function dibujarDemoOctava() {
        const w = canvasOctava.clientWidth;
        const h = canvasOctava.clientHeight;
        const centroY = h * 0.5;
        const amp = h * 0.22;

        ctxOctava.clearRect(0, 0, w, h);

        ctxOctava.save();
        ctxOctava.strokeStyle = 'rgba(80, 58, 44, 0.2)';
        ctxOctava.setLineDash([5, 5]);
        ctxOctava.beginPath();
        ctxOctava.moveTo(0, centroY);
        ctxOctava.lineTo(w, centroY);
        ctxOctava.stroke();
        ctxOctava.restore();

        const kBase = (Math.PI * 2 * 2) / w;
        ctxOctava.save();
        ctxOctava.strokeStyle = '#d06136';
        ctxOctava.lineWidth = 2.8;
        ctxOctava.beginPath();
        for (let x = 0; x <= w; x += 2) {
            const y = centroY - amp * Math.sin(kBase * x - fase * 0.6);
            if (x === 0) ctxOctava.moveTo(x, y);
            else ctxOctava.lineTo(x, y);
        }
        ctxOctava.stroke();

        const kOctava = (Math.PI * 2 * 4) / w;
        ctxOctava.strokeStyle = '#6f965e';
        ctxOctava.lineWidth = 2.4;
        ctxOctava.beginPath();
        for (let x = 0; x <= w; x += 2) {
            const y = centroY - (amp * 0.72) * Math.sin(kOctava * x - fase * 1.2);
            if (x === 0) ctxOctava.moveTo(x, y);
            else ctxOctava.lineTo(x, y);
        }
        ctxOctava.stroke();
        ctxOctava.restore();
    }

    function dibujarJuegoNotas() {
        const w = canvasJuego.clientWidth;
        const h = canvasJuego.clientHeight;
        const centroY = h * 0.52;
        const amp = h * 0.25;

        ctxJuego.clearRect(0, 0, w, h);

        ctxJuego.save();
        ctxJuego.strokeStyle = 'rgba(80, 58, 44, 0.22)';
        ctxJuego.setLineDash([5, 5]);
        ctxJuego.beginPath();
        ctxJuego.moveTo(0, centroY);
        ctxJuego.lineTo(w, centroY);
        ctxJuego.stroke();
        ctxJuego.restore();

        const ciclosObjetivo = objetivoActual.freq / 140;
        const freqJugador = Number(sliderFreq.value);
        const ciclosJugador = freqJugador / 140;

        const kObj = (Math.PI * 2 * ciclosObjetivo) / w;
        const kJug = (Math.PI * 2 * ciclosJugador) / w;

        ctxJuego.save();
        ctxJuego.strokeStyle = 'rgba(208, 97, 54, 0.65)';
        ctxJuego.lineWidth = 2.4;
        ctxJuego.setLineDash([6, 4]);
        ctxJuego.beginPath();
        for (let x = 0; x <= w; x += 2) {
            const y = centroY - amp * Math.sin(kObj * x - fase * (objetivoActual.freq / 300));
            if (x === 0) ctxJuego.moveTo(x, y);
            else ctxJuego.lineTo(x, y);
        }
        ctxJuego.stroke();
        ctxJuego.restore();

        ctxJuego.save();
        ctxJuego.strokeStyle = '#3b7a8c';
        ctxJuego.lineWidth = 3.2;
        ctxJuego.beginPath();
        for (let x = 0; x <= w; x += 2) {
            const ang = kJug * x - fase * (freqJugador / 300);
            const y = centroY - amp * valorFormaOnda(formaOnda, ang);
            if (x === 0) ctxJuego.moveTo(x, y);
            else ctxJuego.lineTo(x, y);
        }
        ctxJuego.stroke();
        ctxJuego.restore();
    }

    function loop() {
        dibujarDemoOctava();
        dibujarJuegoNotas();
        fase += 0.04;
        requestAnimationFrame(loop);
    }

    sliderFreq.addEventListener('input', () => {
        establecerFrecuenciaJugador(Number(sliderFreq.value));
    });

    btnMenos1Hz.addEventListener('click', () => {
        establecerFrecuenciaJugador(Number(sliderFreq.value) - 1);
    });

    btnMas1Hz.addEventListener('click', () => {
        establecerFrecuenciaJugador(Number(sliderFreq.value) + 1);
    });

    btnOctavaAbajo.addEventListener('click', () => {
        establecerFrecuenciaJugador(Number(sliderFreq.value) / 2);
    });

    btnOctavaArriba.addEventListener('click', () => {
        establecerFrecuenciaJugador(Number(sliderFreq.value) * 2);
    });

    botonesOnda.forEach((btn) => {
        btn.addEventListener('click', () => {
            formaOnda = btn.dataset.onda;
            botonesOnda.forEach((b) => b.classList.toggle('activo', b === btn));
        });
    });

    btnEscucharObjetivo.addEventListener('click', () => {
        reproducirTono(objetivoActual.freq, 'sine', 0.75);
    });

    btnEscucharTuya.addEventListener('click', () => {
        reproducirTono(Number(sliderFreq.value), formaOnda, 0.75);
    });

    btnNuevaNota.addEventListener('click', () => {
        seleccionarNuevaNota();
        reproducirTono(objetivoActual.freq, 'sine', 0.65);
    });

    btnEvaluarNota.addEventListener('click', evaluarIntento);

    // Inicialización
    establecerFrecuenciaJugador(Number(sliderFreq.value));
    redimensionarTodo();
    window.addEventListener('resize', redimensionarTodo);
    requestAnimationFrame(loop);
});