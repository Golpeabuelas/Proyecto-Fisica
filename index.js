const engraneVerde = document.querySelector('.engranaje_verde');
const engraneNaranja = document.querySelector('.engranaje_naranja');
const engraneBeige = document.querySelector('.engranaje_beige');
const palanca = document.querySelector('.palanca');
const canvas = document.querySelector('.lienzo_onda');
const contenedorSecciones = document.querySelector('.contenedor_secciones');
const textoSubtitulo = document.querySelector('.texto_subtitulo');
const dientesAcostados = document.querySelectorAll('.dientes_acostados > div');
const tornillo = document.querySelector('.tornillo');
const enlaceImagenPantalla = document.querySelector('.enlace_imagen_pantalla');
const imagenPantalla = document.querySelector('.imagen_pantalla');

const RUTAS_SECCIONES = [
    {
        href: 'ondas.html',
        img: 'img/ondas.png',
        alt: 'Ir a Ondas, ¿qué son?'
    },
    {
        href: 'cancelacion.html',
        img: 'img/cancelacion.png',
        alt: 'Ir a Cancelación de ruido'
    },
    {
        href: 'musica.html',
        img: 'img/musica.png',
        alt: 'Ir a Instrumentos'
    },
    {
        href: 'agua.html',
        img: 'img/agua.png',
        alt: 'Ir a Piedras en el agua'
    }
];

if (!engraneVerde || !engraneNaranja || !engraneBeige || !palanca || !canvas) {
    console.warn('Falta algún elemento requerido en el DOM.');
}

const ctx = canvas.getContext('2d');

const SECCIONES = [
    { titulo: 'Ondas, ¿qué son?',   pos: '12.5%' },
    { titulo: 'Cancelación de ruido', pos: '37.5%' },
    { titulo: 'Instrumentos',         pos: '62.5%' },
    { titulo: 'Piedras en el agua',   pos: '87.5%' }
];
let indiceSeccion = 0;

const MAG_NARANJA = 28.75 / 43.75;
const MAG_BEIGE = 28.75 / 35.625;
const OFFSET_NARANJA = 15;
const OFFSET_BEIGE = 15;

const DOS_PI = Math.PI * 2;
const RAD_A_DEG = 180 / Math.PI;
const EPSILON_2PI = DOS_PI - 1e-4;
const DURACION_BORRADO_MS = 500;

let arrastrando = false;
let avanceAntihorarioRad = 0;
let giroTotalAcumuladoRad = 0;
let anguloPunteroAnt = 0;

let borrandoGradualmente = false;
let fraccionVisibleBorrado = 0;
let inicioBorradoMs = 0;
let frameBorradoId = null;

function actualizarSeccionUI(nuevoIndice) {
    indiceSeccion = nuevoIndice % SECCIONES.length;
    const data = SECCIONES[indiceSeccion];

    if (contenedorSecciones) {
        contenedorSecciones.style.setProperty('--pos-x', data.pos);
    }

    if (textoSubtitulo) {
        textoSubtitulo.classList.add('cambiando');
        setTimeout(() => {
            textoSubtitulo.textContent = data.titulo;
            textoSubtitulo.classList.remove('cambiando');
        }, 220);
    }
}

function cancelarBorradoGradual() {
    if (frameBorradoId !== null) {
        cancelAnimationFrame(frameBorradoId);
        frameBorradoId = null;
    }
    borrandoGradualmente = false;
    fraccionVisibleBorrado = 0;
}

function redimensionarCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dibujarOnda();
}

function limpiarEjeYCanvas() {
    const ancho = canvas.clientWidth;
    const alto  = canvas.clientHeight;
    if (!ancho || !alto) return;

    ctx.clearRect(0, 0, ancho, alto);

    const centroY = alto / 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(80, 58, 44, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, centroY);
    ctx.lineTo(ancho, centroY);
    ctx.stroke();
    ctx.restore();
}

function dibujarOnda() {
    const ancho = canvas.clientWidth;
    const alto  = canvas.clientHeight;
    if (!ancho || !alto) return;

    limpiarEjeYCanvas();

    const progreso = borrandoGradualmente
        ? Math.max(0, Math.min(1, fraccionVisibleBorrado))
        : Math.max(0, Math.min(1, avanceAntihorarioRad / DOS_PI));

    if (progreso <= 0) return;

    const centroY = alto / 2;
    const amplitud = alto * 0.32;
    const ciclosEnPantalla = 2;
    const k = (DOS_PI * ciclosEnPantalla) / ancho;
    const xLimite = ancho * progreso;

    ctx.save();
    ctx.strokeStyle = '#d06136';
    ctx.lineWidth = Math.max(2.5, ancho * 0.007);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    const paso = 2;
    for (let x = 0; x <= xLimite; x += paso) {
        const y = centroY - amplitud * Math.sin(k * x + avanceAntihorarioRad);
        if (x === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    const yFinal = centroY - amplitud * Math.sin(k * xLimite + avanceAntihorarioRad);
    ctx.lineTo(xLimite, yFinal);
    ctx.stroke();

    ctx.fillStyle = '#503a2c';
    ctx.beginPath();
    ctx.arc(xLimite, yFinal, Math.max(4, ancho * 0.011), 0, DOS_PI);
    ctx.fill();
    ctx.restore();
}

function actualizarEngranajeAcostado(radianesTotales) {
    if (!dientesAcostados.length) return;

    const contenedor = dientesAcostados[0].parentElement;
    const anchoTotal = contenedor.clientWidth;
    if (!anchoTotal) return;

    const desplazamientoPx = ((radianesTotales * MAG_BEIGE) / DOS_PI) * (anchoTotal * 0.5);

    dientesAcostados.forEach((diente) => {
        const baseLeft = diente.offsetLeft;
        const anchoDiente = diente.offsetWidth;
        const posMod = (((baseLeft + desplazamientoPx + anchoDiente) % (anchoTotal + anchoDiente)) + (anchoTotal + anchoDiente)) % (anchoTotal + anchoDiente) - anchoDiente;
        const deltaX = posMod - baseLeft;
        diente.style.transform = `translateX(${deltaX}px)`;
    });

    if (tornillo) {
        tornillo.style.transform = `rotate(${radianesTotales * RAD_A_DEG * MAG_BEIGE}deg)`;
    }
}

function actualizarEngranajes() {
    const gradosVerde = -(avanceAntihorarioRad * RAD_A_DEG);
    const gradosNaranja = (avanceAntihorarioRad * RAD_A_DEG) * MAG_NARANJA + OFFSET_NARANJA;
    const gradosBeige = (avanceAntihorarioRad * RAD_A_DEG) * MAG_BEIGE + OFFSET_BEIGE;

    engraneVerde.style.transform = `rotate(${gradosVerde}deg)`;
    engraneNaranja.style.transform = `rotate(${gradosNaranja}deg)`;
    engraneBeige.style.transform = `rotate(${gradosBeige}deg)`;

    actualizarEngranajeAcostado(giroTotalAcumuladoRad);
    dibujarOnda();
}

function obtenerAnguloPunteroRad(evento) {
    const rect = engraneVerde.getBoundingClientRect();
    const centroX = rect.left + rect.width / 2;
    const centroY = rect.top + rect.height / 2;

    const clienteX = evento.touches ? evento.touches[0].clientX : evento.clientX;
    const clienteY = evento.touches ? evento.touches[0].clientY : evento.clientY;

    return Math.atan2(clienteY - centroY, clienteX - centroX);
}

function terminarArrastre() {
    if (!arrastrando) return;
    arrastrando = false;
    document.body.style.cursor = 'default';
}

function pasoBorradoGradual(ahoraMs) {
    if (!borrandoGradualmente) return;

    const transcurrido = ahoraMs - inicioBorradoMs;
    const t = Math.min(1, transcurrido / DURACION_BORRADO_MS);

    fraccionVisibleBorrado = 1 - t;
    dibujarOnda();

    if (t < 1) {
        frameBorradoId = requestAnimationFrame(pasoBorradoGradual);
    } else {
        borrandoGradualmente = false;
        fraccionVisibleBorrado = 0;
        avanceAntihorarioRad = 0;
        frameBorradoId = null;
        limpiarEjeYCanvas();
        mostrarImagenPantalla(indiceSeccion);
    }
}

function aplicarTopeYReiniciarCiclo() {
    terminarArrastre();

    actualizarSeccionUI(indiceSeccion + 1);

    avanceAntihorarioRad = 0;
    engraneVerde.style.transform   = 'rotate(0deg)';
    engraneNaranja.style.transform = `rotate(${OFFSET_NARANJA}deg)`;
    engraneBeige.style.transform   = `rotate(${OFFSET_BEIGE}deg)`;

    cancelarBorradoGradual();
    borrandoGradualmente = true;
    fraccionVisibleBorrado = 1;
    inicioBorradoMs = performance.now();
    frameBorradoId = requestAnimationFrame(pasoBorradoGradual);
}

function iniciarArrastre(e) {
    e.preventDefault();
    ocultarImagenRapido();
    cancelarBorradoGradual();
    arrastrando = true;
    anguloPunteroAnt = obtenerAnguloPunteroRad(e);
    document.body.style.cursor = 'grabbing';
}

function moverArrastre(e) {
    if (!arrastrando) return;

    const anguloPunteroAct = obtenerAnguloPunteroRad(e);
    let deltaHorario = anguloPunteroAct - anguloPunteroAnt;

    if (deltaHorario > Math.PI)  deltaHorario -= DOS_PI;
    if (deltaHorario < -Math.PI) deltaHorario += DOS_PI;

    const deltaAntihorario = -deltaHorario;
    anguloPunteroAnt = anguloPunteroAct;

    const siguienteAvance = Math.max(0, avanceAntihorarioRad + deltaAntihorario);

    if (siguienteAvance >= EPSILON_2PI) {
        giroTotalAcumuladoRad += (DOS_PI - avanceAntihorarioRad);
        actualizarEngranajeAcostado(giroTotalAcumuladoRad);
        aplicarTopeYReiniciarCiclo();
        return;
    }

    giroTotalAcumuladoRad += (siguienteAvance - avanceAntihorarioRad);
    avanceAntihorarioRad = siguienteAvance;
    actualizarEngranajes();
}

function mostrarImagenPantalla(indice) {
    if (!enlaceImagenPantalla || !imagenPantalla) return;
    const datos = RUTAS_SECCIONES[indice % RUTAS_SECCIONES.length];

    enlaceImagenPantalla.href = datos.href;
    enlaceImagenPantalla.setAttribute('aria-label', datos.alt);

    if (datos.img) {
        imagenPantalla.src = datos.img;
        imagenPantalla.alt = datos.alt;
    }

    enlaceImagenPantalla.classList.add('visible');
}

function ocultarImagenRapido() {
    if (!enlaceImagenPantalla) return;
    enlaceImagenPantalla.classList.remove('visible');
}

palanca.addEventListener('mousedown', iniciarArrastre);
palanca.addEventListener('touchstart', iniciarArrastre, { passive: false });

window.addEventListener('mousemove', moverArrastre);
window.addEventListener('touchmove', moverArrastre, { passive: false });

window.addEventListener('mouseup', terminarArrastre);
window.addEventListener('touchend', terminarArrastre);

window.addEventListener('resize', () => {
    redimensionarCanvas();
    actualizarEngranajeAcostado(giroTotalAcumuladoRad);
});

actualizarSeccionUI(0);
mostrarImagenPantalla(0);
redimensionarCanvas();
actualizarEngranajes();