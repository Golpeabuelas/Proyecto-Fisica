document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('canvasOndaInfo');
    const leyendaParte = document.getElementById('leyendaParte');
    const botonesFiltro = document.querySelectorAll('.btn_pill');
    const tarjetasParte = document.querySelectorAll('.tarjeta_parte');
    const elementosRevelar = document.querySelectorAll('.revelar');

    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const DESCRIPCIONES = {
        todas: 'Mostrando todas las partes de una onda periódica',
        cresta: 'Cresta: punto más alto por encima del reposo',
        valle: 'Valle: punto más bajo por debajo del reposo',
        amplitud: 'Amplitud: altura desde el eje central hasta la cresta o valle',
        longitud: 'Longitud de onda: distancia entre dos crestas consecutivas'
    };

    let parteActiva = 'todas';
    let fase = 0;

    function activarParte(parte) {
        parteActiva = parte;

        if (leyendaParte && DESCRIPCIONES[parte]) {
            leyendaParte.textContent = DESCRIPCIONES[parte];
        }

        botonesFiltro.forEach((btn) => {
            btn.classList.toggle('activo', btn.dataset.parte === parte);
        });

        tarjetasParte.forEach((card) => {
            card.classList.toggle('seleccionada', card.dataset.parte === parte && parte !== 'todas');
        });
    }

    botonesFiltro.forEach((btn) => {
        btn.addEventListener('click', () => activarParte(btn.dataset.parte));
    });

    tarjetasParte.forEach((card) => {
        card.addEventListener('click', () => {
            activarParte(card.dataset.parte);
            canvas.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
    });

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

    function redimensionar() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function dibujarCuadriculaYCentro(w, h, centroY) {
        ctx.save();
        ctx.strokeStyle = 'rgba(80, 58, 44, 0.09)';
        ctx.lineWidth = 1;

        const pasoX = w / 12;
        const pasoY = h / 8;
        for (let x = pasoX; x < w; x += pasoX) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
        }
        for (let y = pasoY; y < h; y += pasoY) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(80, 58, 44, 0.35)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, centroY);
        ctx.lineTo(w, centroY);
        ctx.stroke();
        ctx.restore();
    }

    function anotarMarcadores(w, centroY, amplitud, longitudOndaPx) {
        const offsetFase = ((fase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const xCresta = ((Math.PI / 2 + offsetFase) / ((Math.PI * 2) / longitudOndaPx)) % longitudOndaPx + longitudOndaPx * 0.5;
        const yCresta = centroY - amplitud;

        const xValle = xCresta + longitudOndaPx * 0.5;
        const yValle = centroY + amplitud;

        ctx.save();
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';

        if (parteActiva === 'cresta' || parteActiva === 'todas') {
            ctx.fillStyle = '#d06136';
            ctx.beginPath();
            ctx.arc(xCresta, yCresta, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillText('Cresta', xCresta, yCresta - 11);
        }

        if (parteActiva === 'valle' || parteActiva === 'todas') {
            ctx.fillStyle = '#5c7f4e';
            ctx.beginPath();
            ctx.arc(xValle, yValle, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillText('Valle', xValle, yValle + 18);
        }

        if (parteActiva === 'amplitud' || parteActiva === 'todas') {
            ctx.strokeStyle = '#503a2c';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(xCresta, centroY);
            ctx.lineTo(xCresta, yCresta);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#503a2c';
            ctx.textAlign = 'left';
            ctx.fillText('Amplitud', xCresta + 9, centroY - amplitud * 0.5 + 4);
        }

        if (parteActiva === 'longitud' || parteActiva === 'todas') {
            const xSegundaCresta = xCresta + longitudOndaPx;
            if (xSegundaCresta < w - 16) {
                const yCota = Math.max(18, yCresta - 24);
                ctx.strokeStyle = '#604735';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(xCresta, yCota);
                ctx.lineTo(xSegundaCresta, yCota);
                ctx.moveTo(xCresta, yCota - 5);
                ctx.lineTo(xCresta, yCota + 5);
                ctx.moveTo(xSegundaCresta, yCota - 5);
                ctx.lineTo(xSegundaCresta, yCota + 5);
                ctx.stroke();

                ctx.fillStyle = '#503a2c';
                ctx.textAlign = 'center';
                ctx.fillText('Longitud de onda', (xCresta + xSegundaCresta) / 2, yCota - 7);
            }
        }

        ctx.restore();
    }

    function animar() {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        const centroY = h * 0.54;
        const amplitud = h * 0.25;
        const longitudOndaPx = Math.max(90, w / 2.6);
        const k = (Math.PI * 2) / longitudOndaPx;

        ctx.clearRect(0, 0, w, h);
        dibujarCuadriculaYCentro(w, h, centroY);

        ctx.save();
        ctx.strokeStyle = '#d06136';
        ctx.lineWidth = Math.max(3, w * 0.006);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
            const y = centroY - amplitud * Math.sin(k * x - fase);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        anotarMarcadores(w, centroY, amplitud, longitudOndaPx);

        fase += 0.03;
        requestAnimationFrame(animar);
    }

    redimensionar();
    window.addEventListener('resize', redimensionar);
    requestAnimationFrame(animar);
});