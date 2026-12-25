/* ==========================================================================
   No Longer In Backlog - Database Layer (SQLite)
   ========================================================================== */

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'backlog.db');
const db = new sqlite3.Database(dbPath);

// Enable foreign keys and verify schema
db.serialize(() => {
  db.run("PRAGMA foreign_keys = ON;");
  
  // Create Users Table with role
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Migration support: Add role column if users table was created previously without it
  db.run("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'", (err) => {
    // Silently ignore error if column already exists
  });
  
  // Create Games Table
  db.run(`
    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      rawg_id TEXT,
      title TEXT NOT NULL,
      cover_image TEXT,
      platform TEXT NOT NULL,
      category TEXT NOT NULL,
      date_completed TEXT,
      rating INTEGER,
      recommendation TEXT,
      comment TEXT,
      release_year TEXT,
      available_platforms TEXT,
      genre TEXT,
      is_year_favorite INTEGER DEFAULT 0,
      is_decade_favorite INTEGER DEFAULT 0,
      is_decade_only INTEGER DEFAULT 0,
      added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Migration support: Add genre column to games if not exists
  db.run("ALTER TABLE games ADD COLUMN genre TEXT", (err) => {});

  // Migration support: Add is_year_favorite column to games if not exists
  db.run("ALTER TABLE games ADD COLUMN is_year_favorite INTEGER DEFAULT 0", (err) => {});

  // Migration support: Add is_decade_favorite column to games if not exists
  db.run("ALTER TABLE games ADD COLUMN is_decade_favorite INTEGER DEFAULT 0", (err) => {});

  // Migration support: Add is_decade_only column to games if not exists
  db.run("ALTER TABLE games ADD COLUMN is_decade_only INTEGER DEFAULT 0", (err) => {});

  // Migration support: Add groups column to games if not exists (JSON array string)
  db.run("ALTER TABLE games ADD COLUMN groups TEXT DEFAULT '[]'", (err) => {});

  // Create Profiles Table
  db.run(`
    CREATE TABLE IF NOT EXISTS profiles (
      user_id INTEGER PRIMARY KEY,
      avatar_url TEXT,
      bio TEXT,
      social_twitter TEXT,
      social_instagram TEXT,
      social_twitch TEXT,
      social_youtube TEXT,
      tag_steam TEXT,
      tag_psn TEXT,
      tag_xbox TEXT,
      tag_switch TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Migration support: Add location and new profile tag columns if not exists
  db.run("ALTER TABLE profiles ADD COLUMN location TEXT", (err) => {});
  db.run("ALTER TABLE profiles ADD COLUMN social_discord TEXT", (err) => {});
  db.run("ALTER TABLE profiles ADD COLUMN tag_riot TEXT", (err) => {});
  db.run("ALTER TABLE profiles ADD COLUMN tag_epic TEXT", (err) => {});
  db.run("ALTER TABLE profiles ADD COLUMN tag_battlenet TEXT", (err) => {});

  // Create Follows Table
  db.run(`
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL,
      followed_id INTEGER NOT NULL,
      PRIMARY KEY (follower_id, followed_id),
      FOREIGN KEY(follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(followed_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  
  // Create Site Metrics Table (visits & hearts)
  db.run(`
    CREATE TABLE IF NOT EXISTS site_metrics (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      visits INTEGER DEFAULT 0,
      hearts INTEGER DEFAULT 0
    )
  `);
  db.run("INSERT OR IGNORE INTO site_metrics (id, visits, hearts) VALUES (1, 0, 0)");

  // Create Now Playing Table (max 6 active games)
  db.run(`
    CREATE TABLE IF NOT EXISTS now_playing (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      rawg_id TEXT,
      source TEXT DEFAULT 'manual',
      title TEXT NOT NULL,
      cover_image TEXT,
      platform TEXT NOT NULL,
      added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  db.run("ALTER TABLE now_playing ADD COLUMN rawg_id TEXT", () => {});
  db.run("ALTER TABLE now_playing ADD COLUMN source TEXT DEFAULT 'manual'", () => {});

  // Create About Profile Table (single-owner About Me card & bio)
  db.run(`
    CREATE TABLE IF NOT EXISTS about_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT,
      title TEXT,
      handle TEXT,
      status TEXT,
      contact_text TEXT,
      contact_url TEXT,
      avatar_url TEXT,
      heading TEXT,
      bio TEXT
    )
  `);

  // Seed default admin user if not exists
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'change-me-in-env';
  db.get("SELECT id FROM users WHERE role = 'admin' LIMIT 1", async (err, row) => {
    if (err) {
      console.error("Error checking admin user:", err);
      return;
    }
    if (!row) {
      try {
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(adminPass, salt);
        db.run("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')", [adminUser, hash], (err2) => {
          if (err2) console.error("Error seeding admin user:", err2);
          else console.log(`Usuario administrador '${adminUser}' creado.`);
        });
      } catch (errBcrypt) {
        console.error("Bcrypt error during admin seed:", errBcrypt);
      }
    }
  });
});

// --- Promisified Database Helper Methods ---

function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function getRow(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function getAllRows(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

// --- Auth Methods ---

async function registerUser(username, passwordHash) {
  const sql = `INSERT INTO users (username, password_hash) VALUES (?, ?)`;
  try {
    const result = await runQuery(sql, [username, passwordHash]);
    return result.lastID;
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      throw new Error('El nombre de usuario ya está registrado.');
    }
    throw err;
  }
}

async function getUserByUsername(username) {
  const sql = `SELECT * FROM users WHERE username = ?`;
  return await getRow(sql, [username]);
}

async function getUserById(id) {
  const sql = `SELECT id, username, created_at FROM users WHERE id = ?`;
  return await getRow(sql, [id]);
}

// --- Games Methods (Protected/Private) ---

async function getGamesByUserId(userId) {
  const sql = `SELECT * FROM games WHERE user_id = ? ORDER BY added_at DESC`;
  const rows = await getAllRows(sql, [userId]);
  return rows.map(r => ({
    id: r.id,
    rawgId: r.rawg_id,
    title: r.title,
    coverImage: r.cover_image,
    platform: r.platform,
    category: r.category,
    dateCompleted: r.date_completed,
    rating: r.rating,
    recommendation: r.recommendation,
    comment: r.comment,
    releaseYear: r.release_year,
    availablePlatforms: JSON.parse(r.available_platforms || '[]'),
    genre: r.genre,
    isYearFavorite: Boolean(r.is_year_favorite),
    isDecadeFavorite: Boolean(r.is_decade_favorite),
    isDecadeOnly: Boolean(r.is_decade_only),
    groups: JSON.parse(r.groups || '[]')
  }));
}

async function saveGame(userId, gameData) {
  const { id, rawgId, title, coverImage, platform, category, dateCompleted, rating, recommendation, comment, releaseYear, availablePlatforms, genre, isYearFavorite, isDecadeFavorite, isDecadeOnly, groups } = gameData;
  const availablePlatformsStr = JSON.stringify(availablePlatforms || [platform]);
  const isYearFavVal = isYearFavorite ? 1 : 0;
  const isDecadeFavVal = isDecadeFavorite ? 1 : 0;
  const isDecadeOnlyVal = isDecadeOnly ? 1 : 0;
  const groupsStr = JSON.stringify(Array.isArray(groups) ? groups : []);

  // Ensure uniqueness of year favorite if set to true
  if (isYearFavVal === 1 && dateCompleted && String(dateCompleted).length >= 4) {
    const gameYear = String(dateCompleted).substring(0, 4);
    await runQuery(
      `UPDATE games SET is_year_favorite = 0 WHERE user_id = ? AND id != ? AND date_completed LIKE ?`,
      [userId, id, `${gameYear}%`]
    );
  }

  // Ensure uniqueness of decade favorite if set to true
  if (isDecadeFavVal === 1) {
    const yrStr = (dateCompleted || releaseYear || '').substring(0, 4);
    const yearNum = parseInt(yrStr, 10);
    if (!isNaN(yearNum)) {
      const decadeStart = Math.floor(yearNum / 10) * 10;
      const decadeEnd = decadeStart + 9;
      const allUserGames = await getAllRows(`SELECT id, date_completed, release_year FROM games WHERE user_id = ? AND id != ?`, [userId, id]);
      for (const g of allUserGames) {
        const gYear = parseInt((g.date_completed || g.release_year || '').substring(0, 4), 10);
        if (!isNaN(gYear) && gYear >= decadeStart && gYear <= decadeEnd) {
          await runQuery(`UPDATE games SET is_decade_favorite = 0 WHERE id = ? AND user_id = ?`, [g.id, userId]);
        }
      }
    }
  }
  
  // Check if game already exists for this user to update, otherwise insert
  const existing = await getRow(`SELECT id FROM games WHERE id = ? AND user_id = ?`, [id, userId]);
  
  if (existing) {
    const sql = `
      UPDATE games 
      SET title = ?, cover_image = ?, platform = ?, category = ?, date_completed = ?, rating = ?, recommendation = ?, comment = ?, release_year = ?, available_platforms = ?, genre = ?, is_year_favorite = ?, is_decade_favorite = ?, is_decade_only = ?, groups = ?
      WHERE id = ? AND user_id = ?
    `;
    await runQuery(sql, [title, coverImage, platform, category, dateCompleted, rating, recommendation, comment, releaseYear, availablePlatformsStr, genre || '', isYearFavVal, isDecadeFavVal, isDecadeOnlyVal, groupsStr, id, userId]);
    return id;
  } else {
    const sql = `
      INSERT INTO games (id, user_id, rawg_id, title, cover_image, platform, category, date_completed, rating, recommendation, comment, release_year, available_platforms, genre, is_year_favorite, is_decade_favorite, is_decade_only, groups)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await runQuery(sql, [
      id, userId, rawgId, title, coverImage, platform, category, dateCompleted, rating, recommendation, comment, releaseYear, availablePlatformsStr, genre || '', isYearFavVal, isDecadeFavVal, isDecadeOnlyVal, groupsStr
    ]);
    return id;
  }
}

async function deleteGame(userId, gameId) {
  const sql = `DELETE FROM games WHERE id = ? AND user_id = ?`;
  const result = await runQuery(sql, [gameId, userId]);
  if (result.changes === 0) {
    throw new Error('Juego no encontrado o no autorizado.');
  }
  return true;
}

// --- Public Access Methods (Lector Mode) ---

async function getGamesByUsername(username) {
  // Get user first
  const user = await getUserByUsername(username);
  if (!user) {
    throw new Error('Usuario no encontrado');
  }
  
  // Return their games list (hide user password hashes obviously!)
  const sql = `SELECT * FROM games WHERE user_id = ? ORDER BY added_at DESC`;
  const rows = await getAllRows(sql, [user.id]);
  return rows.map(r => ({
    id: r.id,
    rawgId: r.rawg_id,
    title: r.title,
    coverImage: r.cover_image,
    platform: r.platform,
    category: r.category,
    dateCompleted: r.date_completed,
    rating: r.rating,
    recommendation: r.recommendation,
    comment: r.comment,
    releaseYear: r.release_year,
    availablePlatforms: JSON.parse(r.available_platforms || '[]'),
    genre: r.genre,
    isYearFavorite: Boolean(r.is_year_favorite),
    isDecadeFavorite: Boolean(r.is_decade_favorite),
    isDecadeOnly: Boolean(r.is_decade_only),
    groups: JSON.parse(r.groups || '[]')
  }));
}

async function setYearFavorite(userId, gameId) {
  const game = await getRow(`SELECT * FROM games WHERE id = ? AND user_id = ?`, [gameId, userId]);
  if (!game) throw new Error('Juego no encontrado.');

  const currentFav = game.is_year_favorite === 1;
  const gameYear = (game.date_completed || '').substring(0, 4);

  if (currentFav) {
    await runQuery(`UPDATE games SET is_year_favorite = 0 WHERE id = ? AND user_id = ?`, [gameId, userId]);
    return { gameId, isYearFavorite: false, year: gameYear };
  } else {
    if (gameYear && gameYear !== '0000') {
      await runQuery(
        `UPDATE games SET is_year_favorite = 0 WHERE user_id = ? AND date_completed LIKE ?`,
        [userId, `${gameYear}%`]
      );
    } else {
      await runQuery(
        `UPDATE games SET is_year_favorite = 0 WHERE user_id = ? AND (date_completed LIKE '0000%' OR date_completed IS NULL)`,
        [userId]
      );
    }
    await runQuery(`UPDATE games SET is_year_favorite = 1 WHERE id = ? AND user_id = ?`, [gameId, userId]);
    return { gameId, isYearFavorite: true, year: gameYear };
  }
}

async function setDecadeFavorite(userId, gameId) {
  const game = await getRow(`SELECT * FROM games WHERE id = ? AND user_id = ?`, [gameId, userId]);
  if (!game) throw new Error('Juego no encontrado.');

  const currentFav = game.is_decade_favorite === 1;
  const yearNum = parseInt((game.date_completed || game.release_year || '2020').substring(0, 4), 10);
  const decadeStart = Math.floor(yearNum / 10) * 10;
  const decadeEnd = decadeStart + 9;

  if (currentFav) {
    await runQuery(`UPDATE games SET is_decade_favorite = 0 WHERE id = ? AND user_id = ?`, [gameId, userId]);
    return { gameId, isDecadeFavorite: false, decade: `${decadeStart}s` };
  } else {
    // Clear other decade favorites for games in this decade for this user
    const allUserGames = await getAllRows(`SELECT id, date_completed, release_year FROM games WHERE user_id = ?`, [userId]);
    for (const g of allUserGames) {
      const gYear = parseInt((g.date_completed || g.release_year || '2020').substring(0, 4), 10);
      if (gYear >= decadeStart && gYear <= decadeEnd) {
        await runQuery(`UPDATE games SET is_decade_favorite = 0 WHERE id = ? AND user_id = ?`, [g.id, userId]);
      }
    }
    await runQuery(`UPDATE games SET is_decade_favorite = 1 WHERE id = ? AND user_id = ?`, [gameId, userId]);
    return { gameId, isDecadeFavorite: true, decade: `${decadeStart}s` };
  }
}

async function getAllUsers() {
  const sql = `SELECT id, username, role, created_at FROM users WHERE role != 'admin' ORDER BY username ASC`;
  return await getAllRows(sql);
}

async function deleteUser(userId) {
  const sql = `DELETE FROM users WHERE id = ? AND role != 'admin'`;
  const result = await runQuery(sql, [userId]);
  if (result.changes === 0) {
    throw new Error('Usuario no encontrado o no autorizado.');
  }
  return true;
}

async function changeUserPassword(userId, passwordHash) {
  const sql = `UPDATE users SET password_hash = ? WHERE id = ? AND role != 'admin'`;
  const result = await runQuery(sql, [passwordHash, userId]);
  if (result.changes === 0) {
    throw new Error('Usuario no encontrado o no autorizado.');
  }
  return true;
}

async function getProfileByUserId(userId) {
  const sql = `SELECT * FROM profiles WHERE user_id = ?`;
  const profile = await getRow(sql, [userId]);
  if (!profile) {
    return {
      user_id: userId,
      avatar_url: '',
      bio: '',
      location: '',
      social_twitter: '',
      social_instagram: '',
      social_twitch: '',
      social_youtube: '',
      social_discord: '',
      tag_steam: '',
      tag_psn: '',
      tag_xbox: '',
      tag_switch: '',
      tag_riot: '',
      tag_epic: '',
      tag_battlenet: ''
    };
  }
  return profile;
}

async function saveProfile(userId, profileData) {
  const { avatar_url, bio, location, social_twitter, social_instagram, social_twitch, social_youtube, social_discord, tag_steam, tag_psn, tag_xbox, tag_switch, tag_riot, tag_epic, tag_battlenet } = profileData;
  
  const existing = await getRow(`SELECT user_id FROM profiles WHERE user_id = ?`, [userId]);
  if (existing) {
    const sql = `
      UPDATE profiles
      SET avatar_url = ?, bio = ?, location = ?, social_twitter = ?, social_instagram = ?, social_twitch = ?, social_youtube = ?, social_discord = ?, tag_steam = ?, tag_psn = ?, tag_xbox = ?, tag_switch = ?, tag_riot = ?, tag_epic = ?, tag_battlenet = ?
      WHERE user_id = ?
    `;
    await runQuery(sql, [
      avatar_url || '', bio || '', location || '', social_twitter || '', social_instagram || '', social_twitch || '', social_youtube || '', social_discord || '',
      tag_steam || '', tag_psn || '', tag_xbox || '', tag_switch || '', tag_riot || '', tag_epic || '', tag_battlenet || '', userId
    ]);
  } else {
    const sql = `
      INSERT INTO profiles (user_id, avatar_url, bio, location, social_twitter, social_instagram, social_twitch, social_youtube, social_discord, tag_steam, tag_psn, tag_xbox, tag_switch, tag_riot, tag_epic, tag_battlenet)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await runQuery(sql, [
      userId, avatar_url || '', bio || '', location || '', social_twitter || '', social_instagram || '', social_twitch || '', social_youtube || '', social_discord || '',
      tag_steam || '', tag_psn || '', tag_xbox || '', tag_switch || '', tag_riot || '', tag_epic || '', tag_battlenet || ''
    ]);
  }
  return true;
}

async function getProfileByUsername(username) {
  const user = await getUserByUsername(username);
  if (!user) {
    throw new Error('Usuario no encontrado');
  }
  return await getProfileByUserId(user.id);
}

async function toggleFollow(followerId, followedId) {
  if (followerId === followedId) {
    throw new Error('No puedes seguirte a ti mismo.');
  }
  const existing = await getRow(`SELECT 1 FROM follows WHERE follower_id = ? AND followed_id = ?`, [followerId, followedId]);
  if (existing) {
    await runQuery(`DELETE FROM follows WHERE follower_id = ? AND followed_id = ?`, [followerId, followedId]);
    return false;
  } else {
    await runQuery(`INSERT INTO follows (follower_id, followed_id) VALUES (?, ?)`, [followerId, followedId]);
    return true;
  }
}

async function getFollowStats(userId) {
  const followersRow = await getRow(`SELECT COUNT(*) as count FROM follows WHERE followed_id = ?`, [userId]);
  const followingRow = await getRow(`SELECT COUNT(*) as count FROM follows WHERE follower_id = ?`, [userId]);
  return {
    followersCount: followersRow ? followersRow.count : 0,
    followingCount: followingRow ? followingRow.count : 0
  };
}

async function isFollowingUser(followerId, followedId) {
  if (!followerId) return false;
  const existing = await getRow(`SELECT 1 FROM follows WHERE follower_id = ? AND followed_id = ?`, [followerId, followedId]);
  return !!existing;
}

// --- Site Metrics (Visits & Hearts) ---

async function getSiteMetrics() {
  const row = await getRow(`SELECT visits, hearts FROM site_metrics WHERE id = 1`);
  return row ? { visits: Number(row.visits) || 0, hearts: Number(row.hearts) || 0 } : { visits: 0, hearts: 0 };
}

async function incrementSiteVisits() {
  await runQuery(`INSERT OR IGNORE INTO site_metrics (id, visits, hearts) VALUES (1, 0, 0)`);
  await runQuery(`UPDATE site_metrics SET visits = visits + 1 WHERE id = 1`);
  return await getSiteMetrics();
}

async function incrementSiteHearts() {
  await runQuery(`INSERT OR IGNORE INTO site_metrics (id, visits, hearts) VALUES (1, 0, 0)`);
  await runQuery(`UPDATE site_metrics SET hearts = hearts + 1 WHERE id = 1`);
  return await getSiteMetrics();
}

// --- Now Playing (Max 6) ---

async function getNowPlaying(userId) {
  const rows = await getAllRows(
    `SELECT id, rawg_id, source, title, cover_image, platform, added_at FROM now_playing WHERE user_id = ? ORDER BY added_at ASC`,
    [userId]
  );
  return rows.map(r => ({
    id: r.id,
    rawgId: r.rawg_id || null,
    source: r.source || (r.rawg_id || (r.cover_image && r.cover_image.includes('rawg.io')) ? 'api' : 'manual'),
    title: r.title,
    coverImage: r.cover_image,
    platform: r.platform,
    addedAt: r.added_at
  }));
}

async function addNowPlaying(userId, item) {
  const countRow = await getRow(`SELECT COUNT(*) as cnt FROM now_playing WHERE user_id = ?`, [userId]);
  if (countRow && countRow.cnt >= 6) {
    throw new Error('Máximo 6 juegos en "Jugando actualmente".');
  }
  const id = item.id || String(Date.now());
  const rawgId = item.rawgId ? String(item.rawgId) : null;
  const source = item.source === 'api' || rawgId ? 'api' : 'manual';
  await runQuery(
    `INSERT INTO now_playing (id, user_id, rawg_id, source, title, cover_image, platform) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, rawgId, source, item.title, item.coverImage || null, item.platform || 'PC']
  );
  return { id, rawgId, source, title: item.title, coverImage: item.coverImage || null, platform: item.platform || 'PC' };
}

async function deleteNowPlaying(userId, id) {
  await runQuery(`DELETE FROM now_playing WHERE id = ? AND user_id = ?`, [id, userId]);
  return true;
}

// --- About Me Profile ---

async function getAboutProfileData() {
  const r = await getRow(`SELECT * FROM about_profile WHERE id = 1`);
  if (!r) return null;
  return {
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

async function saveAboutProfileData(p) {
  await runQuery(
    `INSERT INTO about_profile (id, name, title, handle, status, contact_text, contact_url, avatar_url, heading, bio)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       title = excluded.title,
       handle = excluded.handle,
       status = excluded.status,
       contact_text = excluded.contact_text,
       contact_url = excluded.contact_url,
       avatar_url = excluded.avatar_url,
       heading = excluded.heading,
       bio = excluded.bio`,
    [
      p.name || '',
      p.title || '',
      p.handle || '',
      p.status || '',
      p.contactText || '',
      p.contactUrl || '',
      p.avatarUrl || '',
      p.heading || '',
      p.bio || ''
    ]
  );
  return await getAboutProfileData();
}

module.exports = {
  registerUser,
  getUserByUsername,
  getUserById,
  getGamesByUserId,
  saveGame,
  deleteGame,
  getGamesByUsername,
  getAllUsers,
  deleteUser,
  changeUserPassword,
  getProfileByUserId,
  saveProfile,
  getProfileByUsername,
  toggleFollow,
  getFollowStats,
  isFollowingUser,
  setYearFavorite,
  setDecadeFavorite,
  getSiteMetrics,
  incrementSiteVisits,
  incrementSiteHearts,
  getNowPlaying,
  addNowPlaying,
  deleteNowPlaying,
  getAboutProfileData,
  saveAboutProfileData
};
