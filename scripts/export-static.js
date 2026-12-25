/* ==========================================================================
   Export SQLite data to static JSON for GitHub Pages (read-only deployment)
   Usage: npm run export-static
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(__dirname, '..', 'backlog.db');
const outDir = path.join(__dirname, '..', 'public', 'data');
const outFile = path.join(outDir, 'site-data.json');

if (!fs.existsSync(dbPath)) {
  console.error('No se encontró backlog.db en la raíz del proyecto.');
  process.exit(1);
}

const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY);

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows || [])));
  });
}

(async () => {
  try {
    const gameRows = await all(`SELECT * FROM games ORDER BY added_at DESC`);
    const games = gameRows.map(r => ({
      id: r.id,
      rawgId: r.rawg_id || null,
      title: r.title,
      coverImage: r.cover_image || null,
      platform: r.platform || 'PC',
      category: r.category || 'Terminado',
      dateCompleted: r.date_completed || null,
      rating: r.rating,
      recommendation: r.recommendation || 'yes',
      comment: r.comment || '',
      releaseYear: r.release_year || '',
      availablePlatforms: JSON.parse(r.available_platforms || '[]'),
      genre: r.genre || '',
      isYearFavorite: Boolean(r.is_year_favorite),
      isDecadeFavorite: Boolean(r.is_decade_favorite),
      isDecadeOnly: Boolean(r.is_decade_only),
      groups: JSON.parse(r.groups || '[]')
    }));

    let nowPlaying = [];
    try {
      const npRows = await all(`SELECT id, rawg_id, source, title, cover_image, platform, added_at FROM now_playing ORDER BY added_at ASC`);
      nowPlaying = npRows.map(r => ({
        id: r.id,
        rawgId: r.rawg_id || null,
        source: r.source || 'manual',
        title: r.title,
        coverImage: r.cover_image || null,
        platform: r.platform || 'PC',
        addedAt: r.added_at
      }));
    } catch {
      nowPlaying = [];
    }

    let aboutProfile = null;
    try {
      const rows = await all(`SELECT * FROM about_profile WHERE id = 1`);
      if (rows[0]) {
        const r = rows[0];
        aboutProfile = {
          name: r.name || '',
          title: r.title || '',
          handle: r.handle || '',
          status: r.status || '',
          contactText: r.contact_text || '',
          contactUrl: r.contact_url || '',
          avatarUrl: r.avatar_url || '',
          heading: r.heading || '',
          bio: r.bio || ''
        };
      }
    } catch {
      aboutProfile = null;
    }

    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      games,
      nowPlaying,
      aboutProfile
    };

    fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');
    console.log(`Exportación lista: ${games.length} juegos y ${nowPlaying.length} en curso -> public/data/site-data.json`);
  } catch (err) {
    console.error('Error al exportar datos:', err);
    process.exitCode = 1;
  } finally {
    db.close();
  }
})();
