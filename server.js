/* ==========================================================================
   No Longer In Backlog - Express Backend Server
   ========================================================================== */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'backlog_fallback_secret_key';

// Helper function to decode and save Base64 images
function saveBase64Image(base64Str, subfolder) {
  if (!base64Str || !base64Str.startsWith('data:image/')) {
    return base64Str;
  }
  
  const matches = base64Str.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return base64Str;
  }
  
  const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
  const data = matches[2];
  const buffer = Buffer.from(data, 'base64');
  
  const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 11)}.${ext}`;
  const uploadDir = path.join(__dirname, 'public', 'uploads', subfolder);
  
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  const filepath = path.join(uploadDir, filename);
  fs.writeFileSync(filepath, buffer);
  
  return `/uploads/${subfolder}/${filename}`;
}

// --- Middleware & Security Setup ---

// Enable CORS
app.use(cors());

// Configure Helmet with Content Security Policy (CSP) to allow RAWG assets and Lucide CDNs
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com", "https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https://*"],
      connectSrc: ["'self'"]
    }
  }
}));

// Body parsers
app.use(express.json({ limit: '20mb' })); // Increase limit for high-res 9:16 PNG & Base64 image payloads
app.use(express.urlencoded({ limit: '20mb', extended: true }));

// Serve static frontend assets from 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// --- Authentication Middleware (Single-User Mode Support) ---

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extract 'Bearer <token>'
  
  if (!token) {
    // Single user mode: default to admin user (id: 1)
    req.user = { id: 1, username: 'iDeathGaze', role: 'admin' };
    return next();
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      // In single user mode, still allow access as default user
      req.user = { id: 1, username: 'iDeathGaze', role: 'admin' };
      return next();
    }
    req.user = user;
    next();
  });
}

// --- Auth Endpoints ---

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  const { username, password } = req.body;
  
  // Validation
  if (!username || !password) {
    return res.status(400).json({ error: 'Nombre de usuario y contraseña son requeridos.' });
  }
  
  const trimmedUser = username.trim();
  if (trimmedUser.length < 3 || trimmedUser.length > 20) {
    return res.status(400).json({ error: 'El nombre de usuario debe tener entre 3 y 20 caracteres.' });
  }
  
  // Check alphanumeric username to prevent injection issues or weird routing characters
  if (!/^[a-zA-Z0-9_]+$/.test(trimmedUser)) {
    return res.status(400).json({ error: 'El nombre de usuario solo puede contener letras, números y guiones bajos.' });
  }
  
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
  }
  
  try {
    // Check if user already exists
    const existing = await db.getUserByUsername(trimmedUser);
    if (existing) {
      return res.status(400).json({ error: 'El nombre de usuario ya está registrado.' });
    }
    
    // Hash password securely
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    // Save to Database
    const userId = await db.registerUser(trimmedUser, passwordHash);
    
    res.status(201).json({ message: 'Usuario registrado exitosamente.', userId });
  } catch (err) {
    console.error('Error during registration:', err);
    res.status(500).json({ error: 'Error del servidor durante el registro.' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Por favor, ingresa tu usuario y contraseña.' });
  }
  
  try {
    // Retrieve user
    const user = await db.getUserByUsername(username.trim());
    if (!user) {
      return res.status(400).json({ error: 'Usuario o contraseña incorrectos.' });
    }
    
    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Usuario o contraseña incorrectos.' });
    }
    
    // Generate JWT token including user role
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' } // Token valid for 7 days
    );
    
    res.json({
      message: 'Inicio de sesión exitoso.',
      token,
      username: user.username,
      role: user.role
    });
  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ error: 'Error del servidor durante el inicio de sesión.' });
  }
});

// --- RAWG API Proxy Endpoint (API Key Security) ---

// GET /api/search
app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ error: 'Debe proveer un parámetro de búsqueda "q".' });
  }
  
  const RAWG_API_KEY = process.env.RAWG_API_KEY;
  if (!RAWG_API_KEY) {
    return res.status(500).json({ error: 'RAWG API Key no configurada en el servidor.' });
  }
  
  try {
    const url = `https://api.rawg.io/api/games?key=${RAWG_API_KEY}&search=${encodeURIComponent(query)}&page_size=8`;
    
    // Import node-fetch dynamically or use global fetch (Node.js 18+ has native fetch)
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`RAWG API responded with status ${response.status}`);
    }
    
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error('RAWG Proxy error:', err);
    res.status(500).json({ error: 'Error al consultar la base de datos de RAWG.' });
  }
});

// GET /api/proxy-image?url=... - Proxies remote images with CORS headers to prevent canvas tainting in html2canvas
app.get('/api/proxy-image', async (req, res) => {
  const imageUrl = req.query.url;
  if (!imageUrl) {
    return res.status(400).send('Missing url parameter');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(imageUrl);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return res.status(400).send('Invalid protocol');
    }
  } catch (e) {
    return res.status(400).send('Invalid url parameter');
  }
  
  try {
    const response = await fetch(parsedUrl.toString());
    if (!response.ok) {
      return res.status(response.status).send('Failed to fetch image');
    }
    
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return res.status(400).send('URL did not return an image');
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buffer);
  } catch (err) {
    console.error('Proxy image error:', err);
    res.status(500).send('Error proxying image');
  }
});

// POST /api/save-showcase - Saves generated social media showcase image directly to public/downloads/
app.post('/api/save-showcase', (req, res) => {
  const { imageBase64, filename } = req.body;
  if (!imageBase64) {
    return res.status(400).json({ error: 'Falta el contenido imageBase64.' });
  }

  try {
    const rawName = filename || `juegos-terminados-${Date.now()}.png`;
    const safeFilename = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const downloadsDir = path.join(__dirname, 'public', 'downloads');

    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir, { recursive: true });
    }

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const filePath = path.join(downloadsDir, safeFilename);
    fs.writeFileSync(filePath, buffer);

    console.log(`[Showcase Saved] Image saved to ${filePath} (${buffer.length} bytes)`);

    res.json({
      success: true,
      url: `/downloads/${safeFilename}`,
      filename: safeFilename,
      bytes: buffer.length
    });
  } catch (err) {
    console.error('Error saving showcase to disk:', err);
    res.status(500).json({ error: 'Error al guardar la imagen en el servidor.' });
  }
});

// --- Games Library CRUD Endpoints (Protected) ---

// GET /api/games
app.get('/api/games', authenticateToken, async (req, res) => {
  try {
    const games = await db.getGamesByUserId(req.user.id);
    res.json(games);
  } catch (err) {
    console.error('Error fetching games:', err);
    res.status(500).json({ error: 'Error al obtener la biblioteca de videojuegos.' });
  }
});

// POST /api/games
app.post('/api/games', authenticateToken, async (req, res) => {
  const gameData = req.body;
  
  // Validation
  if (!gameData.id || !gameData.title || !gameData.platform) {
    return res.status(400).json({ error: 'Los campos ID, título y plataforma son obligatorios.' });
  }
  
  // XSS protection - sanitize text inputs
  const sanitize = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  };
  
  let coverImage = gameData.coverImage;
  try {
    coverImage = saveBase64Image(coverImage, 'games');
  } catch (err) {
    console.error('Error saving game cover image:', err);
  }
  
  const sanitizedGame = {
    ...gameData,
    title: sanitize(gameData.title),
    comment: sanitize(gameData.comment || ''),
    platform: sanitize(gameData.platform),
    genre: sanitize(gameData.genre || ''),
    coverImage: coverImage
  };
  
  try {
    const savedId = await db.saveGame(req.user.id, sanitizedGame);
    res.status(201).json({ message: 'Juego guardado exitosamente.', id: savedId });
  } catch (err) {
    console.error('Error saving game:', err);
    res.status(500).json({ error: 'Error al guardar el videojuego.' });
  }
});

// DELETE /api/games/:id
app.delete('/api/games/:id', authenticateToken, async (req, res) => {
  try {
    await db.deleteGame(req.user.id, req.params.id);
    res.json({ message: 'Videojuego eliminado exitosamente.' });
  } catch (err) {
    console.error('Error deleting game:', err);
    res.status(500).json({ error: err.message || 'Error al eliminar el videojuego.' });
  }
});

// PUT /api/games/:id/year-favorite
app.put('/api/games/:id/year-favorite', authenticateToken, async (req, res) => {
  try {
    const result = await db.setYearFavorite(req.user.id, req.params.id);
    res.json({ message: 'Juego favorito del año actualizado.', ...result });
  } catch (err) {
    console.error('Error toggling year favorite:', err);
    res.status(500).json({ error: err.message || 'Error al actualizar el favorito del año.' });
  }
});

// PUT /api/games/:id/decade-favorite
app.put('/api/games/:id/decade-favorite', authenticateToken, async (req, res) => {
  try {
    const result = await db.setDecadeFavorite(req.user.id, req.params.id);
    res.json({ message: 'Juego favorito de la década actualizado.', ...result });
  } catch (err) {
    console.error('Error toggling decade favorite:', err);
    res.status(500).json({ error: err.message || 'Error al actualizar el favorito de la década.' });
  }
});

// --- Player Profile Endpoints (Protected & Public) ---

// GET /api/profile - Get profile of the logged-in user
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const profile = await db.getProfileByUserId(req.user.id);
    const stats = await db.getFollowStats(req.user.id);
    res.json({
      ...profile,
      followersCount: stats.followersCount,
      followingCount: stats.followingCount
    });
  } catch (err) {
    console.error('Error getting profile:', err);
    res.status(500).json({ error: 'Error al obtener el perfil.' });
  }
});

// POST /api/profile - Save/update profile of the logged-in user
app.post('/api/profile', authenticateToken, async (req, res) => {
  const profileData = req.body;
  try {
    if (profileData.avatar_url) {
      profileData.avatar_url = saveBase64Image(profileData.avatar_url, 'avatars');
    }
  } catch (err) {
    console.error('Error saving avatar image:', err);
  }
  
  try {
    await db.saveProfile(req.user.id, profileData);
    res.json({ message: 'Perfil guardado exitosamente.' });
  } catch (err) {
    console.error('Error saving profile:', err);
    res.status(500).json({ error: 'Error al guardar el perfil.' });
  }
});

// GET /api/profile/public/:username - Get profile of another user
app.get('/api/profile/public/:username', async (req, res) => {
  try {
    const targetUser = await db.getUserByUsername(req.params.username);
    if (!targetUser) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    const profile = await db.getProfileByUserId(targetUser.id);
    const stats = await db.getFollowStats(targetUser.id);
    
    // Check if the current user is following the target user
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    let currentUserId = null;
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        currentUserId = decoded.id;
      } catch (err) {
        // Ignore token verify error for public endpoint
      }
    }
    
    const isFollowing = await db.isFollowingUser(currentUserId, targetUser.id);
    
    res.json({
      ...profile,
      followersCount: stats.followersCount,
      followingCount: stats.followingCount,
      isFollowing: isFollowing
    });
  } catch (err) {
    console.error('Error getting public profile:', err);
    res.status(500).json({ error: 'Error al obtener el perfil público.' });
  }
});

// POST /api/profile/follow/toggle/:username - Toggle follow/unfollow for a user
app.post('/api/profile/follow/toggle/:username', authenticateToken, async (req, res) => {
  try {
    const targetUser = await db.getUserByUsername(req.params.username);
    if (!targetUser) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    
    if (req.user.id === targetUser.id) {
      return res.status(400).json({ error: 'No puedes seguirte a ti mismo.' });
    }
    
    const isFollowing = await db.toggleFollow(req.user.id, targetUser.id);
    const stats = await db.getFollowStats(targetUser.id);
    
    res.json({
      message: isFollowing ? 'Ahora sigues a este usuario.' : 'Has dejado de seguir a este usuario.',
      isFollowing,
      followersCount: stats.followersCount,
      followingCount: stats.followingCount
    });
  } catch (err) {
    console.error('Error toggling follow:', err);
    res.status(500).json({ error: 'Error al procesar la solicitud de seguimiento.' });
  }
});

// --- Public Endpoints (Lector Mode - Read Only) ---

// GET /api/games/public/:username
app.get('/api/games/public/:username', async (req, res) => {
  const username = req.params.username;
  try {
    const games = await db.getGamesByUsername(username);
    res.json(games);
  } catch (err) {
    console.error('Error fetching public profile:', err);
    if (err.message === 'Usuario no encontrado') {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }
    res.status(500).json({ error: 'Error al consultar el perfil de usuario.' });
  }
});

// --- Administration Middleware & Endpoints (MASTER User Capabilities) ---

function authenticateAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Acceso denegado. Permisos de administrador requeridos.' });
    }
    next();
  });
}

// GET /api/admin/users - List all users (except admins)
app.get('/api/admin/users', authenticateAdmin, async (req, res) => {
  try {
    const users = await db.getAllUsers();
    res.json(users);
  } catch (err) {
    console.error('Error fetching admin users:', err);
    res.status(500).json({ error: 'Error al obtener la lista de usuarios.' });
  }
});

// DELETE /api/admin/users/:id - Delete any user account (except admins)
app.delete('/api/admin/users/:id', authenticateAdmin, async (req, res) => {
  try {
    await db.deleteUser(req.params.id);
    res.json({ message: 'Usuario eliminado exitosamente.' });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ error: err.message || 'Error al eliminar el usuario.' });
  }
});

// POST /api/admin/users/:id/change-password - Change any user's password (except admins)
app.post('/api/admin/users/:id/change-password', authenticateAdmin, async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    await db.changeUserPassword(req.params.id, passwordHash);
    res.json({ message: 'Contraseña cambiada exitosamente.' });
  } catch (err) {
    console.error('Error changing user password:', err);
    res.status(500).json({ error: err.message || 'Error al cambiar la contraseña.' });
  }
});

// --- Site Metrics Endpoints (Visits & Hearts) ---

app.get('/api/metrics', async (req, res) => {
  try {
    const metrics = await db.getSiteMetrics();
    res.json(metrics);
  } catch (err) {
    console.error('Error fetching site metrics:', err);
    res.status(500).json({ error: 'Error al obtener métricas.' });
  }
});

app.post('/api/metrics/visit', async (req, res) => {
  try {
    const metrics = await db.incrementSiteVisits();
    res.json(metrics);
  } catch (err) {
    console.error('Error incrementing visits:', err);
    res.status(500).json({ error: 'Error al registrar visita.' });
  }
});

app.post('/api/metrics/heart', async (req, res) => {
  try {
    const metrics = await db.incrementSiteHearts();
    res.json(metrics);
  } catch (err) {
    console.error('Error incrementing hearts:', err);
    res.status(500).json({ error: 'Error al registrar corazón.' });
  }
});

// --- Now Playing Endpoints (Max 6) ---

app.get('/api/now-playing', authenticateToken, async (req, res) => {
  try {
    const items = await db.getNowPlaying(req.user.id);
    res.json(items);
  } catch (err) {
    console.error('Error fetching now playing:', err);
    res.status(500).json({ error: 'Error al obtener juegos en curso.' });
  }
});

app.post('/api/now-playing', authenticateToken, async (req, res) => {
  const { id, rawgId, source, title, coverImage, platform } = req.body || {};
  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: 'El título es obligatorio.' });
  }
  const cleanTitle = String(title).trim().replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cleanPlatform = String(platform || 'PC').trim().replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let finalCover = coverImage || null;
  try {
    finalCover = saveBase64Image(finalCover, 'games');
  } catch (e) {
    console.error('Error saving now-playing cover:', e);
  }
  try {
    const saved = await db.addNowPlaying(req.user.id, {
      id: id || String(Date.now()),
      rawgId: rawgId || null,
      source: source === 'api' || rawgId ? 'api' : 'manual',
      title: cleanTitle,
      coverImage: finalCover,
      platform: cleanPlatform
    });
    res.status(201).json(saved);
  } catch (err) {
    console.error('Error adding now playing:', err);
    res.status(400).json({ error: err.message || 'No se pudo agregar el juego.' });
  }
});

app.delete('/api/now-playing/:id', authenticateToken, async (req, res) => {
  try {
    await db.deleteNowPlaying(req.user.id, req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting now playing:', err);
    res.status(500).json({ error: 'Error al quitar el juego.' });
  }
});

// --- About Me Profile Endpoints ---

app.get('/api/about-profile', async (req, res) => {
  try {
    const profile = await db.getAboutProfileData();
    res.json(profile || {});
  } catch (err) {
    console.error('Error fetching about profile:', err);
    res.status(500).json({ error: 'Error al obtener el perfil.' });
  }
});

app.post('/api/about-profile', authenticateToken, async (req, res) => {
  const body = req.body || {};
  const clean = (v) => (typeof v === 'string' ? v.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;') : '');
  let finalAvatar = typeof body.avatarUrl === 'string' ? body.avatarUrl.trim() : '';
  try {
    finalAvatar = saveBase64Image(finalAvatar, 'avatars');
  } catch (e) {
    console.error('Error saving about avatar:', e);
  }
  try {
    const saved = await db.saveAboutProfileData({
      name: clean(body.name),
      title: clean(body.title),
      handle: clean(body.handle),
      status: clean(body.status),
      contactText: clean(body.contactText),
      contactUrl: clean(body.contactUrl),
      avatarUrl: finalAvatar,
      heading: clean(body.heading),
      bio: clean(body.bio)
    });
    res.json(saved);
  } catch (err) {
    console.error('Error saving about profile:', err);
    res.status(500).json({ error: 'Error al guardar el perfil.' });
  }
});

// --- Catch-All for Client Routing (Public Index) ---
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`Servidor No Longer In Backlog iniciado en puerto ${PORT}`);
  console.log(`Accede en: http://localhost:${PORT}`);
  console.log(`===================================================`);
});
