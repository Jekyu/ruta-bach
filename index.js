/**
 * BASE DE DATOS HISTÓRICA, GEOGRÁFICA Y MUSICAL DE J. S. BACH (1685–1750)
 * Contiene las 8 etapas cronológicas con coordenadas exactas, relato histórico,
 * identificador de Wikipedia en español, ID de video de YouTube y enlace a YouTube Music.
 */
const bachJourneyData = fetch('info.json') 

// Variables de estado de la aplicación
let currentIndex = 0;
let currentTab = 'bio';
let map;
let markers = [];
let fullRoutePolyline;
let activeRoutePolyline;
const wikiCache = {}; // Caché en memoria para no repetir peticiones a Wikipedia

/**
 * Inicializa el mapa de Leaflet con teselas de OpenStreetMap,
 * dibuja la ruta histórica completa y coloca los marcadores numerados.
 */
function initMap() {
    // Crear mapa centrado en Alemania central
    map = L.map('map', {
        zoomControl: true,
        scrollWheelZoom: true
    }).setView([51.5, 11.2], 7);

    // Capa base de OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> colaboradores'
    }).addTo(map);

    // Extraer array de coordenadas en orden cronológico
    const allCoords = bachJourneyData.map(item => item.coords);

    // Línea de ruta completa (trazo punteado sutil en color tinta/dorado)
    fullRoutePolyline = L.polyline(allCoords, {
        color: '#735611',
        weight: 3,
        opacity: 0.45,
        dashArray: '8, 8'
    }).addTo(map);

    // Línea de progreso recorrido hasta la etapa actual (trazo continuo borgoña/dorado)
    activeRoutePolyline = L.polyline([allCoords[0]], {
        color: '#6B242B',
        weight: 4.5,
        opacity: 0.9
    }).addTo(map);

    // Crear marcadores numerados interactivos para cada ciudad
    bachJourneyData.forEach((stage, index) => {
        const customIcon = L.divIcon({
            className: 'custom-div-icon',
            html: `<div id="marker-pin-${index}" class="bach-marker ${index === 0 ? 'active' : ''}">${stage.id}</div>`,
            iconSize: [38, 38],
            iconAnchor: [19, 19]
        });

        const marker = L.marker(stage.coords, { icon: customIcon })
            .addTo(map)
            .bindTooltip(`<strong>${stage.id}. ${stage.city}</strong> (${stage.years})`, {
                direction: 'top',
                offset: [0, -16]
            });

        // Al hacer clic en un marcador, navegar a esa etapa
        marker.on('click', () => {
            selectStage(index);
        });

        markers.push(marker);
    });
}

/**
 * Construye los botones de etapas en la barra de línea de tiempo horizontal
 */
function renderTimeline() {
    const container = document.getElementById('timeline-steps');
    container.innerHTML = '';

    bachJourneyData.forEach((stage, index) => {
        const btn = document.createElement('button');
        btn.id = `timeline-btn-${index}`;
        btn.className = `timeline-step px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border shrink-0 ${
            index === currentIndex
                ? 'bg-burgundy text-parchment-50 border-gold-400 shadow-sm font-semibold'
                : 'bg-parchment-50/80 text-ink-muted hover:bg-parchment-100 hover:text-ink border-parchment-300'
        }`;
        btn.innerHTML = `
            <span class="w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                index === currentIndex ? 'bg-gold-400 text-ink' : 'bg-parchment-200 text-ink'
            }">${stage.id}</span>
            <span>${stage.city}</span>
            <span class="hidden xl:inline text-[11px] opacity-75">(${stage.years.split('–')[0]})</span>
        `;
        btn.addEventListener('click', () => selectStage(index));
        container.appendChild(btn);
    });
}

/**
 * Selecciona una etapa cronológica, actualiza el mapa con vuelo suave (flyTo),
 * resalta la línea de recorrido y actualiza las 3 pestañas del panel derecho.
 */
function selectStage(index) {
    if (index < 0 || index >= bachJourneyData.length) return;
    currentIndex = index;
    const stage = bachJourneyData[index];

    // 1. Actualizar estado visual de los marcadores en el mapa
    bachJourneyData.forEach((_, idx) => {
        const pinEl = document.getElementById(`marker-pin-${idx}`);
        if (pinEl) {
            if (idx === index) {
                pinEl.classList.add('active');
            } else {
                pinEl.classList.remove('active');
            }
        }
    });

    // 2. Actualizar línea de ruta recorrida hasta la ciudad seleccionada
    const traversedCoords = bachJourneyData.slice(0, index + 1).map(s => s.coords);
    activeRoutePolyline.setLatLngs(traversedCoords);

    // 3. Animación suave de cámara (flyTo) hacia la ciudad
    map.flyTo(stage.coords, stage.zoom, {
        duration: 1.4,
        easeLinearity: 0.25
    });

    // 4. Actualizar tarjeta flotante en el mapa
    document.getElementById('map-badge-step').textContent = `Etapa ${stage.id} de ${bachJourneyData.length}`;
    document.getElementById('map-badge-years').textContent = stage.years;
    document.getElementById('map-badge-city').textContent = stage.city;
    document.getElementById('map-badge-role').textContent = stage.subtitle;

    // 5. Actualizar botones de navegación Anterior / Siguiente y Línea de tiempo
    document.getElementById('btn-prev').disabled = (index === 0);
    document.getElementById('btn-next').disabled = (index === bachJourneyData.length - 1);
    renderTimeline();

    // Desplazar suavemente el botón activo a la vista en móviles/tablets
    const activeTimelineBtn = document.getElementById(`timeline-btn-${index}`);
    if (activeTimelineBtn) {
        activeTimelineBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    // 6. Actualizar cabecera del panel derecho
    document.getElementById('detail-period').textContent = stage.years;
    document.getElementById('detail-region').textContent = stage.region;
    document.getElementById('detail-city').textContent = stage.city;
    document.getElementById('detail-subtitle').textContent = stage.subtitle;

    // 7. Actualizar Pestaña 1: Vida y Obra de Bach
    document.getElementById('bio-role').textContent = stage.role;
    document.getElementById('bio-work-title').textContent = stage.workTitle;
    const storyContainer = document.getElementById('bio-story');
    storyContainer.innerHTML = stage.story.map(paragraph => `<p>${paragraph}</p>`).join('');

    // 8. Actualizar Pestaña 2: Contexto de la Ciudad (Wikipedia REST API)
    loadWikipediaSummary(stage);

    // 9. Actualizar Pestaña 3: Música de la Etapa (YouTube + YouTube Music)
    document.getElementById('music-title').textContent = stage.workTitle;
    document.getElementById('music-bwv').textContent = stage.bwv;
    document.getElementById('music-notes').textContent = stage.musicNotes;

    // Actualizar iframe de YouTube (solo si cambia la URL para evitar parpadeos innecesarios)
    const ytPlayer = document.getElementById('youtube-player');
    const embedUrl = `https://www.youtube.com/embed/${stage.youtubeId}?rel=0`;
    if (ytPlayer.src !== embedUrl) {
        ytPlayer.src = embedUrl;
    }

    // Actualizar enlace de búsqueda directa en YouTube Music
    const ytMusicUrl = `https://music.youtube.com/search?q=${encodeURIComponent(stage.ytMusicQuery)}`;
    document.getElementById('yt-music-link').href = ytMusicUrl;

    // Reiniciar scroll del panel derecho arriba
    document.getElementById('tab-content-container').scrollTop = 0;
}

/**
 * Consulta la API REST oficial de Wikipedia en español sin problemas de CORS
 * Endpoint: https://es.wikipedia.org/api/rest_v1/page/summary/{Titulo}
 */
async function loadWikipediaSummary(stage) {
    const wikiBody = document.getElementById('wiki-body');
    const wikiStatus = document.getElementById('wiki-status');

    // Si ya está en caché, renderizar inmediatamente
    if (wikiCache[stage.wikiTitle]) {
        renderWikipediaContent(wikiCache[stage.wikiTitle], stage, true);
        return;
    }

    wikiStatus.textContent = 'Consultando Wikipedia...';
    wikiBody.innerHTML = `
        <div class="animate-pulse space-y-3 py-2">
            <div class="h-40 bg-parchment-200 rounded-xl w-full"></div>
            <div class="h-4 bg-parchment-200 rounded w-3/4"></div>
            <div class="h-4 bg-parchment-200 rounded w-full"></div>
            <div class="h-4 bg-parchment-200 rounded w-5/6"></div>
        </div>
    `;

    try {
        // La API REST v1 de Wikipedia soporta CORS de forma nativa con origin=*
        const encodedTitle = encodeURIComponent(stage.wikiTitle);
        const endpoint = `https://es.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`;
        
        const response = await fetch(endpoint, {
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}`);
        }

        const data = await response.json();
        wikiCache[stage.wikiTitle] = data;
        renderWikipediaContent(data, stage, true);
    } catch (error) {
        console.warn(`No se pudo cargar Wikipedia para ${stage.city}, usando respaldo elegante:`, error);
        renderWikipediaContent(null, stage, false);
    }
}

/**
 * Renderiza los datos obtenidos de Wikipedia o el texto de respaldo elegante
 */
function renderWikipediaContent(data, stage, isLive) {
    const wikiBody = document.getElementById('wiki-body');
    const wikiStatus = document.getElementById('wiki-status');

    if (isLive && data && data.extract) {
        wikiStatus.textContent = 'Sincronizado con Wikipedia';
        const imageUrl = data.originalimage?.source || data.thumbnail?.source || null;
        const articleUrl = data.content_urls?.desktop?.page || `https://es.wikipedia.org/wiki/${encodeURIComponent(stage.wikiTitle)}`;
        const description = data.description ? `<p class="text-xs font-medium text-gold-700 uppercase tracking-wider mb-2">${data.description}</p>` : '';

        wikiBody.innerHTML = `
            ${imageUrl ? `
                <figure class="rounded-xl overflow-hidden border border-parchment-300 shadow-sm bg-parchment-200">
                    <img src="${imageUrl}" alt="Vista histórica de ${stage.city}" 
                         class="w-full h-48 md:h-56 object-cover"
                         onerror="this.parentElement.style.display='none'">
                    <figcaption class="px-3 py-1.5 text-[11px] text-ink-muted bg-parchment-100 border-t border-parchment-200">
                        Archivo gráfico de ${stage.city} · Wikimedia Commons
                    </figcaption>
                </figure>
            ` : ''}
            <div>
                ${description}
                <p class="text-sm md:text-base text-ink/90 leading-relaxed">${data.extract}</p>
            </div>
            <div class="pt-2">
                <a href="${articleUrl}" target="_blank" rel="noopener noreferrer" 
                   class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-parchment-200 hover:bg-gold-500 text-ink hover:text-white text-xs font-semibold transition-colors border border-parchment-300">
                    Leer artículo completo en Wikipedia
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                </a>
            </div>
        `;
    } else {
        // Respaldo elegante en caso de estar sin conexión o fallo de red
        wikiStatus.textContent = 'Reseña histórica local';
        const articleUrl = `https://es.wikipedia.org/wiki/${encodeURIComponent(stage.wikiTitle)}`;
        wikiBody.innerHTML = `
            <div class="p-4 rounded-xl bg-parchment-100 border border-parchment-300 space-y-3">
                <p class="text-sm md:text-base text-ink/90 leading-relaxed">${stage.fallbackWiki}</p>
                <a href="${articleUrl}" target="_blank" rel="noopener noreferrer" 
                   class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-parchment-200 hover:bg-gold-500 text-ink hover:text-white text-xs font-semibold transition-colors">
                    Consultar en Wikipedia externa →
                </a>
            </div>
        `;
    }
}

/**
 * Cambia entre las 3 pestañas del panel de detalles ('bio', 'wiki', 'music')
 */
function switchTab(tabName) {
    currentTab = tabName;

    // Actualizar estilos de los botones de pestaña
    document.querySelectorAll('.tab-btn').forEach(btn => {
        const isSelected = btn.getAttribute('data-tab') === tabName;
        btn.setAttribute('aria-selected', isSelected);
        if (isSelected) {
            btn.classList.add('bg-parchment-50', 'text-ink', 'shadow-sm', 'border', 'border-gold-400/50');
            btn.classList.remove('text-ink-muted');
        } else {
            btn.classList.remove('bg-parchment-50', 'text-ink', 'shadow-sm', 'border', 'border-gold-400/50');
            btn.classList.add('text-ink-muted');
        }
    });

    // Mostrar el panel correspondiente
    document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.add('hidden');
    });
    const targetPanel = document.getElementById(`panel-${tabName}`);
    if (targetPanel) {
        targetPanel.classList.remove('hidden');
    }
}

// Eventos iniciales al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    selectStage(0); // Iniciar en Eisenach (1685–1695)

    // Eventos de pestañas
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.getAttribute('data-tab'));
        });
    });

    // Botones Anterior / Siguiente
    document.getElementById('btn-prev').addEventListener('click', () => {
        if (currentIndex > 0) selectStage(currentIndex - 1);
    });

    document.getElementById('btn-next').addEventListener('click', () => {
        if (currentIndex < bachJourneyData.length - 1) selectStage(currentIndex + 1);
    });

    // Botón para ver el encuadre completo de toda la ruta en Alemania
    document.getElementById('btn-reset-map').addEventListener('click', () => {
        if (fullRoutePolyline) {
            map.flyToBounds(fullRoutePolyline.getBounds(), {
                padding: [45, 45],
                duration: 1.2
            });
        }
    });

    // Soporte de teclado (Flechas izquierda/derecha para avanzar o retroceder etapas)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' && currentIndex < bachJourneyData.length - 1) {
            selectStage(currentIndex + 1);
        } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
            selectStage(currentIndex - 1);
        }
    });
});
