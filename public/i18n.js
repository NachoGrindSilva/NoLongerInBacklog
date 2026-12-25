/* ==========================================================================
   No Longer In Backlog — Bidirectional ESP / ENG Translator
   ========================================================================== */

(function () {
  'use strict';

  const LANG_STORAGE_KEY = 'nlib_lang';

  const ES_TO_EN = {
    // Landing
    'Colecciones de favoritos': 'Favorite Collections',
    'Diario de juegos completo': 'Full Game Diary',
    '← Volver': '← Back',
    'Entrar al sitio': 'Enter site',
    'Archivo 2026': '2026 Archive',
    'De toda la vida': 'All-Time',
    'Soundtracks': 'Soundtracks',
    'Por año': 'By Year',
    'Década': 'Decade',

    // Header & Drawer
    'Inicio': 'Home',
    'Estadísticas': 'Stats',
    'Acerca de mí': 'About Me',
    'A cerca de mí': 'About Me',
    'Registrar': 'Add Game',
    'Archivo': 'Archive',
    'Por década': 'By Decade',
    'Tu firma en imágenes': 'Image handle',
    'Respaldo local': 'Local backup',
    'Exportar JSON': 'Export JSON',
    'Importar JSON': 'Import JSON',
    'Cargando...': 'Loading...',

    // Left Profile Rail, About Me & Music
    'juegos terminados': 'games finished',
    'Reproducir': 'Play',
    'Detener': 'Stop',
    'Contacto': 'Contact',
    'Jugando': 'Playing',
    'Pensando': 'Thinking',
    'Padre y gamer': 'Father & Gamer',
    '33, Padre y Gamer': '33, Father & Gamer',
    'Jugador & Coleccionista': 'Gamer & Collector',
    'Este es mi intento por llevar un registro de los videojuegos que he terminado a lo largo de mi vida. Si algún día no estoy, pueden encontrar un poco de mí recorriendo estas calles.': 'This is my attempt to keep a record of the video games I have finished throughout my life. If one day I am no longer here, you can find a piece of me walking these streets.',
    'Este es mi registro personal de videojuegos terminados. Guardo cada título que cierro, su fecha, mi nota y las colecciones que mejor representan lo que juego.': 'This is my personal log of finished video games. I keep every title I beat, its completion date, my rating, and the collections that best represent what I play.',

    // Home Annual Sheet
    'Editar meta': 'Edit goal',
    'Puntuación perfecta': 'Perfect score',
    'Favorito del año': 'Game of the year',
    'Sin elegir': 'None yet',
    'Plataforma principal': 'Top platform',
    'Compartir mi año': 'Share my year',

    // Now Playing & Recent
    '+ Agregar juego': '+ Add game',
    'Marcar terminado': 'Mark finished',
    'Quitar': 'Remove',
    'Últimos finalizados': 'Recently finished',
    '+ Nuevo juego': '+ New game',
    'Todavía no hay juegos': 'No games yet',
    'Agregar el primero': 'Add the first one',

    // Collections
    'Favoritos de toda la vida': 'All-Time Favorites',
    'Mejores soundtrack': 'Best Soundtracks',
    'Mejor de su año': 'Best of its year',
    'Mejor de su década': 'Best of its decade',
    'Solo década': 'By Decade',
    'Abanico': 'Fan',
    'Cuadrícula': 'Grid',
    'Lista': 'List',
    '+ Añadir a esta colección': '+ Add to collection',
    '+ Añadir juego': '+ Add game',
    '+ Elegir favorito de año': '+ Pick year favorite',
    '+ Elegir favorito de década': '+ Pick decade favorite',
    'Pasa el cursor sobre una portada o haz clic para ver la ficha': 'Hover a cover or click to view details',
    'Esta colección está vacía': 'This collection is empty',
    'Añade juegos para verlos en abanico.': 'Add games to view them fanned out.',

    // Year / Decade View
    '← Inicio': '← Home',
    'Compartir imagen': 'Share image',
    'puntuación perfecta': 'perfect score',
    'Todas las plataformas': 'All platforms',
    'Otros': 'Other',
    'Más recientes': 'Most recent',
    'Orden anual (#1 → último)': 'Annual order (#1 → latest)',
    'Mejor nota': 'Highest rated',
    'Título (A → Z)': 'Title (A → Z)',
    'Limpiar filtros': 'Clear filters',
    'Sin coincidencias': 'No matches',
    'Ningún juego coincide con el filtro actual.': 'No game matches the current filter.',

    // Stats View
    'Juegos terminados': 'Games finished',
    'Años registrados': 'Years tracked',
    'Plataformas': 'Platforms',
    'Notas': 'Ratings',

    // About View
    'Editar perfil': 'Edit profile',
    'Sobre este diario': 'About this diary',
    'terminados': 'finished',
    'con 10/10': 'rated 10/10',
    'plataforma top': 'top platform',
    'Personalizar tarjeta y bio': 'Customize card & bio',
    'Nombre': 'Name',
    'Subtítulo / Rol': 'Subtitle / Role',
    'Usuario (@handle)': 'Handle (@username)',
    'Estado': 'Status',
    'Texto del botón': 'Button text',
    'Enlace o correo': 'Link or email',
    'Foto / Avatar': 'Photo / Avatar',
    'Subir foto': 'Upload photo',
    'Título del texto': 'Bio heading',
    'Cancelar': 'Cancel',
    'Guardar cambios': 'Save changes',
    'Archivo cargado': 'File loaded',
    'Foto de perfil activa': 'Active profile photo',
    'Sin foto personalizada': 'No custom photo',
    'Usando imagen por defecto': 'Using default image',

    // Modals & Detail Card
    'Nuevo juego': 'New game',
    'Editar juego': 'Edit game',
    'Buscar': 'Search',
    'Manual': 'Manual',
    'Buscar juego': 'Search game',
    'Agregar manual': 'Add manually',
    'Buscar videojuego': 'Search game',
    'Título': 'Title',
    'Portada': 'Cover',
    'Subir imagen desde el equipo': 'Upload image from device',
    'Plataforma': 'Platform',
    'Fecha de término': 'Completion date',
    'Sin fecha exacta': 'No exact date',
    'Nota': 'Rating',
    'Colecciones': 'Collections',
    'Guardar': 'Save',
    'Agregar': 'Add',
    'Cerrar': 'Close',
    'Editar': 'Edit',
    'Copiar': 'Copy',
    'Descargar': 'Download',
    'Horizontal 16:9': 'Landscape 16:9',
    'Color portada': 'Cover color',
    'Naranja': 'Orange',
    'Terminado': 'Finished',
    'Orden': 'Order',
    'Nota personal': 'Personal score',
    'Completado': 'Completed',
    'Favorito de la década': 'Decade favorite',
    'Elegir favorito': 'Pick favorite',
    'Imagen lista': 'Image ready',
    'Abrir en pestaña': 'Open in tab',
    'Descargar PNG': 'Download PNG',
    'Guardada en Descargas y respaldada localmente.': 'Saved to Downloads and backed up locally.',
    'Formato': 'Format',
    'Vertical 4:5': 'Portrait 4:5',
    'Historia 9:16': 'Story 9:16',
    'Mostrar notas': 'Show ratings',
    'Mostrar orden': 'Show order',
    'Copiar imagen': 'Copy image',
    'Descargar imagen': 'Download image',
    'Sin fecha': 'No date',

    // PeekRating Labels
    'Pésimo': 'Awful',
    'Muy malo': 'Very bad',
    'Malo': 'Bad',
    'Flojo': 'Weak',
    'Regular': 'Average',
    'Entretenido': 'Fun',
    'Bueno': 'Good',
    'Muy bueno': 'Great',
    'Excelente': 'Excellent',
    'Obra maestra': 'Masterpiece'
  };

  // Build reverse map (EN -> ES) so switching back to Spanish always works cleanly
  const EN_TO_ES = {};
  Object.entries(ES_TO_EN).forEach(([es, en]) => {
    if (!EN_TO_ES[en]) EN_TO_ES[en] = es;
  });

  const PLACEHOLDER_ES_TO_EN = {
    'Buscar título...': 'Search title...',
    'Ej: Bloodborne, Elden Ring, Zelda...': 'e.g. Bloodborne, Elden Ring, Zelda...',
    'Ej: Silksong, Persona 5, Metroid...': 'e.g. Silksong, Persona 5, Metroid...',
    'Nombre del videojuego': 'Game title',
    'Una línea sobre qué te pareció...': 'One line about what you thought...',
    'O pega una URL de imagen (https://...)': 'Or paste an image URL (https://...)',
    'Pega una URL (https://...)': 'Paste a URL (https://...)',
    '@tuusuario': '@yourhandle'
  };

  function translateText(text, lang) {
    const trimmed = text.trim();
    if (!trimmed) return null;

    if (lang === 'en') {
      if (ES_TO_EN[trimmed]) return ES_TO_EN[trimmed];
      let m;
      if ((m = trimmed.match(/^(\d+)\s+juegos? finalizados? en (\d{4})$/i))) return `${m[1]} ${m[1] === '1' ? 'game' : 'games'} finished in ${m[2]}`;
      if ((m = trimmed.match(/^(\d+)\s+juegos? registrados?$/i))) return `${m[1]} ${m[1] === '1' ? 'game' : 'games'} logged`;
      if ((m = trimmed.match(/^(\d+\/\d+)\s+juegos(?:\s+\(Lleno\))?$/i))) return `${m[1]} games${/Lleno/i.test(trimmed) ? ' (Full)' : ''}`;
      if ((m = trimmed.match(/^(\d+)\s+juegos?$/i))) return `${m[1]} ${m[1] === '1' ? 'game' : 'games'}`;
      if ((m = trimmed.match(/^Ver los (\d+)$/i))) return `View all ${m[1]}`;
      if ((m = trimmed.match(/^Progreso (\d{4})$/i))) return `Progress ${m[1]}`;
      if ((m = trimmed.match(/^Juegos de (\d{4})$/i))) return `Games of ${m[1]}`;
      if ((m = trimmed.match(/^Década (\d{4}s)$/i))) return `${m[1]} Decade`;
      if ((m = trimmed.match(/^(\d+)\s+juegos? terminados?$/i))) return `${m[1]} ${m[1] === '1' ? 'game' : 'games'} finished`;
      if ((m = trimmed.match(/^Completado · (#\d+)$/i))) return `Completed · ${m[1]}`;
      if ((m = trimmed.match(/^en (\d{4})$/i))) return `in ${m[1]}`;
      if ((m = trimmed.match(/^Elegir Favorito (.+)$/i))) return `Set ${m[1]} Favorite`;
      if ((m = trimmed.match(/^Favorito (.+) \(Activo\)$/i))) return `${m[1]} Favorite (Active)`;
      if ((m = trimmed.match(/^Lleno \((\d+)\)$/i))) return `Full (${m[1]})`;
      if ((m = trimmed.match(/^(\d+) terminados en total$/i))) return `${m[1]} finished in total`;
      return null;
    } else {
      if (EN_TO_ES[trimmed]) return EN_TO_ES[trimmed];
      let m;
      if ((m = trimmed.match(/^(\d+)\s+games? finished in (\d{4})$/i))) return `${m[1]} ${m[1] === '1' ? 'juego finalizado' : 'juegos finalizados'} en ${m[2]}`;
      if ((m = trimmed.match(/^(\d+)\s+games? logged$/i))) return `${m[1]} ${m[1] === '1' ? 'juego registrado' : 'juegos registrados'}`;
      if ((m = trimmed.match(/^(\d+\/\d+)\s+games(?:\s+\(Full\))?$/i))) return `${m[1]} juegos${/Full/i.test(trimmed) ? ' (Lleno)' : ''}`;
      if ((m = trimmed.match(/^(\d+)\s+games?$/i))) return `${m[1]} ${m[1] === '1' ? 'juego' : 'juegos'}`;
      if ((m = trimmed.match(/^View all (\d+)$/i))) return `Ver los ${m[1]}`;
      if ((m = trimmed.match(/^Progress (\d{4})$/i))) return `Progreso ${m[1]}`;
      if ((m = trimmed.match(/^Games of (\d{4})$/i))) return `Juegos de ${m[1]}`;
      if ((m = trimmed.match(/^(\d{4}s) Decade$/i))) return `Década ${m[1]}`;
      if ((m = trimmed.match(/^(\d+)\s+games? finished$/i))) return `${m[1]} ${m[1] === '1' ? 'juego terminado' : 'juegos terminados'}`;
      if ((m = trimmed.match(/^Completed · (#\d+)$/i))) return `Completado · ${m[1]}`;
      if ((m = trimmed.match(/^in (\d{4})$/i))) return `en ${m[1]}`;
      if ((m = trimmed.match(/^Set (.+) Favorite$/i))) return `Elegir Favorito ${m[1]}`;
      if ((m = trimmed.match(/^(.+) Favorite \(Active\)$/i))) return `Favorito ${m[1]} (Activo)`;
      if ((m = trimmed.match(/^Full \((\d+)\)$/i))) return `Lleno (${m[1]})`;
      if ((m = trimmed.match(/^(\d+) finished in total$/i))) return `${m[1]} terminados en total`;
      return null;
    }
  }

  let currentLang = localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'es';
  let observer = null;
  let applyTimer = null;

  const SKIP_SELECTORS = '.game-title-text, .list-title-text, .orbit-item-title, .orbit-caption-title, .detail-game-title, .pc-name, .pc-handle, .rail-music-title, .rail-music-artist, .shuffle-heading, #home-year-goty, script, style, textarea, input, option';

  function translateSubtree(root, lang) {
    if (!root) return;
    if (observer) observer.disconnect();

    try {
      // 1. Placeholders
      root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
        if (!el.dataset.esPlaceholder) el.dataset.esPlaceholder = el.getAttribute('placeholder') || '';
        const esPh = el.dataset.esPlaceholder;
        if (lang === 'en' && PLACEHOLDER_ES_TO_EN[esPh]) {
          el.setAttribute('placeholder', PLACEHOLDER_ES_TO_EN[esPh]);
        } else if (lang === 'es') {
          el.setAttribute('placeholder', esPh);
        }
      });

      // 2. Options inside <select>
      root.querySelectorAll('option').forEach(opt => {
        if (!opt.dataset.esText) opt.dataset.esText = opt.textContent;
        const esTxt = opt.dataset.esText;
        if (lang === 'en') {
          const tr = translateText(esTxt, 'en');
          if (tr) opt.textContent = tr;
        } else {
          opt.textContent = esTxt;
        }
      });

      // 3. Text nodes (bidirectional: always works both ES->EN and EN->ES)
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || parent.closest(SKIP_SELECTORS)) continue;

        const raw = node.nodeValue || '';
        if (lang === 'es' && node._esOrig !== undefined) {
          node.nodeValue = node._esOrig;
          delete node._esOrig;
          continue;
        }

        const tr = translateText(raw, lang);
        if (tr && tr !== raw.trim()) {
          if (lang === 'en' && node._esOrig === undefined) node._esOrig = raw;
          const lead = raw.match(/^\s*/)[0];
          const trail = raw.match(/\s*$/)[0];
          node.nodeValue = `${lead}${tr}${trail}`;
        }
      }

      // Special inline labels next to child spans
      const progTitle = document.querySelector('.annual-tracker-title');
      if (progTitle && progTitle.firstChild && progTitle.firstChild.nodeType === 3) {
        progTitle.firstChild.nodeValue = lang === 'en' ? 'Progress ' : 'Progreso ';
      }
      const totalNote = document.querySelector('.rail-total-note');
      if (totalNote && totalNote.lastChild && totalNote.lastChild.nodeType === 3) {
        totalNote.lastChild.nodeValue = lang === 'en' ? ' finished in total' : ' terminados en total';
      }
    } finally {
      if (observer) {
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    }
  }

  function syncLangButtons() {
    document.querySelectorAll('[data-lang-choice]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-lang-choice') === currentLang);
    });
    document.documentElement.lang = currentLang;
  }

  function applySiteLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'es';
    localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    syncLangButtons();
    translateSubtree(document.body, currentLang);
  }

  function reapplySiteLanguage() {
    syncLangButtons();
    if (currentLang === 'en') {
      translateSubtree(document.body, 'en');
    }
  }

  function scheduleTranslate() {
    if (currentLang !== 'en') return;
    clearTimeout(applyTimer);
    applyTimer = setTimeout(() => {
      translateSubtree(document.body, 'en');
    }, 25);
  }

  function initI18n() {
    document.querySelectorAll('[data-lang-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = btn.getAttribute('data-lang-choice') || 'es';
        applySiteLanguage(chosen);
      });
    });

    observer = new MutationObserver(() => {
      if (currentLang === 'en') scheduleTranslate();
    });

    syncLangButtons();
    if (currentLang === 'en') {
      translateSubtree(document.body, 'en');
    } else {
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  window.getSiteLanguage = () => currentLang;
  window.applySiteLanguage = applySiteLanguage;
  window.reapplySiteLanguage = reapplySiteLanguage;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n);
  } else {
    initI18n();
  }
})();
