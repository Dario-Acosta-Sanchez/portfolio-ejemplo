'use strict';

const ejemplos = {
  plana: {
    url: 'https://dario-acosta-sanchez.github.io/Portfolio/',
    nombre: 'CGS Services · Servicio exclusivo y mayordomía en Ibiza',
    titulo: 'CGS Services · Portfolio landing plana · Demo PuntoZero',
    enlace: 'Ver landing plana'
  },
  viva: {
    url: 'https://portfolio-fonsovargas.puntozerosl.es/',
    nombre: 'Fonso Vargas · DJ · Mesa de mezclas interactiva',
    titulo: 'Fonso Vargas · Portfolio viva · Demo PuntoZero',
    enlace: 'Ver estilo viva'
  }
};
const portada = document.querySelector('#portada');
const visor = document.querySelector('#visor');
const acciones = visor.querySelector('.acciones');
const estado = document.querySelector('#estado');
const volver = document.querySelector('#volver');
const alternar = document.querySelector('#alternar');
const destino = document.querySelector('#destino');
const marcos = new Map();
const tituloPortada = document.title;
let activo = null;

function actualizarCarga() {
  const marco = marcos.get(activo);
  estado.replaceChildren();
  estado.hidden = !marco || marco.cargado;
  if (estado.hidden) return;
  if (!marco.demora) {
    estado.textContent = 'Cargando…';
    return;
  }
  const enlace = document.createElement('a');
  enlace.href = ejemplos[activo].url;
  enlace.target = '_blank';
  enlace.rel = 'noopener';
  enlace.textContent = 'Abrir la web en una pestaña nueva';
  estado.append('La web está tardando en cargar.', enlace);
}

// Un marco por estilo conserva la sesión y la posición de desplazamiento.
function obtenerMarco(estilo) {
  if (marcos.has(estilo)) return marcos.get(estilo);
  const elemento = document.createElement('iframe');
  const marco = { elemento, cargado: false, demora: false };
  marcos.set(estilo, marco);
  elemento.title = ejemplos[estilo].nombre;
  elemento.allow = 'autoplay; fullscreen; clipboard-write; web-share; accelerometer; gyroscope; screen-wake-lock';
  elemento.allowFullscreen = true;
  elemento.referrerPolicy = 'strict-origin-when-cross-origin';
  const espera = setTimeout(() => {
    marco.demora = true;
    if (activo === estilo) actualizarCarga();
  }, 10000);
  elemento.addEventListener('load', () => {
    clearTimeout(espera);
    marco.cargado = true;
    if (activo === estilo) {
      elemento.classList.add('visible');
      actualizarCarga();
    }
  }, { once: true });
  elemento.src = ejemplos[estilo].url;
  document.querySelector('#marcos').append(elemento);
  return marco;
}

function mostrarRuta(enfocarVolver = false) {
  const parametro = new URLSearchParams(location.search).get('estilo');
  const anterior = activo;
  activo = Object.hasOwn(ejemplos, parametro) ? parametro : null;
  if (anterior && anterior !== activo) marcos.get(anterior).elemento.blur();
  portada.hidden = portada.inert = Boolean(activo);
  visor.hidden = !activo;
  if (acciones.showPopover) {
    if (activo) acciones.showPopover();
    else acciones.hidePopover();
  }
  document.title = activo ? ejemplos[activo].titulo : tituloPortada;

  if (activo) {
    document.documentElement.dataset.estilo = activo;
    const otro = activo === 'plana' ? 'viva' : 'plana';
    alternar.href = '?estilo=' + otro;
    alternar.setAttribute('aria-label', ejemplos[otro].enlace);
    destino.textContent = ejemplos[otro].enlace;
    obtenerMarco(activo);
  } else {
    delete document.documentElement.dataset.estilo;
  }
  for (const [estilo, marco] of marcos) {
    const oculto = estilo !== activo;
    marco.elemento.inert = oculto;
    marco.elemento.setAttribute('aria-hidden', String(oculto));
    marco.elemento.classList.toggle('visible', !oculto && marco.cargado);
  }
  actualizarCarga();
  if (activo && !anterior && enfocarVolver) volver.focus({ preventScroll: true });
  if (!activo && anterior) document.querySelector('[data-ruta="' + anterior + '"]').focus({ preventScroll: true });
}

// Los clics modificados conservan el comportamiento nativo del enlace.
async function navegar(evento) {
  if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  const href = evento.currentTarget.href;
  const enfocarVolver = !activo && evento.detail === 0;
  if (activo && enPantallaCompleta()) {
    try {
      const salir = document.exitFullscreen || document.webkitExitFullscreen;
      await salir.call(document);
    } catch {
      // La navegación sigue disponible si el navegador rechaza la salida.
    }
  }
  history.pushState(null, '', href);
  mostrarRuta(enfocarVolver);
}

function enPantallaCompleta() {
  return document.fullscreenElement || document.webkitFullscreenElement;
}

function elevarAcciones() {
  if (activo && enPantallaCompleta() && acciones.showPopover) {
    acciones.hidePopover();
    acciones.showPopover();
  }
}

const origenes = new Set();
function prepararConexion(evento) {
  const origen = new URL(ejemplos[evento.currentTarget.dataset.ruta].url).origin;
  if (origenes.has(origen)) return;
  origenes.add(origen);
  const enlace = document.createElement('link');
  enlace.rel = 'preconnect';
  enlace.href = origen;
  document.head.append(enlace);
}

for (const tarjeta of document.querySelectorAll('[data-ruta]')) {
  tarjeta.addEventListener('click', navegar);
  for (const tipo of ['pointerenter', 'pointerdown', 'focus']) {
    tarjeta.addEventListener(tipo, prepararConexion, { passive: true });
  }
}
volver.addEventListener('click', navegar);
alternar.addEventListener('click', navegar);
document.addEventListener('fullscreenchange', elevarAcciones);
document.addEventListener('webkitfullscreenchange', elevarAcciones);
window.addEventListener('popstate', () => mostrarRuta());
mostrarRuta();
