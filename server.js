require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { createClient } = require('@libsql/client/web');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '/')));

// Initialize Turso Client
// Falls back to a local SQLite file (local.db) if URL/Token are not provided in .env
const dbUrl = process.env.TURSO_DB_URL || 'file:local.db';
const dbToken = process.env.TURSO_DB_AUTH_TOKEN;

const db = createClient({
    url: dbUrl,
    authToken: dbToken,
});

async function initDB() {
    try {
        await db.execute(`
            CREATE TABLE IF NOT EXISTS dersler (
                dersId TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                myScore REAL DEFAULT 0,
                yourScore REAL DEFAULT 0
            )
        `);

        await db.execute(`
            CREATE TABLE IF NOT EXISTS muzik (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                singer TEXT NOT NULL,
                song TEXT NOT NULL,
                date TEXT NOT NULL
            )
        `);

        // Seed default dersler if empty
        const dersCountData = await db.execute('SELECT COUNT(*) as count FROM dersler');
        const dersCount = dersCountData.rows[0].count;
        
        if (dersCount === 0) {
            const subjects = [
                ['edeb', 'Edebiyat'],
                ['mat', 'Matematik'],
                ['tarih', 'Tarih'],
                ['kimya', 'Kimya'],
                ['fizik', 'Fizik'],
                ['biyo', 'Biyoloji'],
                ['din', 'Din'],
                ['ing', 'İngilizce'],
                ['felsefe', 'Felsefe'],
                ['islam', 'İslam Kült.']
            ];
            for (let sub of subjects) {
                await db.execute({ sql: 'INSERT INTO dersler (dersId, name) VALUES (?, ?)', args: sub });
            }
        }
        
        console.log('✅ Turso Database Initialized Successfully');
    } catch (err) {
        console.error('❌ Turso Initialization Error:', err.message);
    }
}
initDB();

// ------------------------------------
// ROUTES
// ------------------------------------

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// --- Dersler API ---
app.get('/api/dersler', async (req, res) => {
    try {
        const result = await db.execute('SELECT * FROM dersler');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/dersler/:dersId', async (req, res) => {
    try {
        const { myScore, yourScore } = req.body;
        const dersId = req.params.dersId;
        
        await db.execute({
            sql: `UPDATE dersler SET myScore = ?, yourScore = ? WHERE dersId = ?`,
            args: [myScore, yourScore, dersId]
        });
        
        const result = await db.execute({
            sql: 'SELECT * FROM dersler WHERE dersId = ?',
            args: [dersId]
        });
        
        res.json(result.rows[0] || {});
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Müzik API ---
app.get('/api/muzik', async (req, res) => {
    try {
        // Fetch ordered by id descending
        const result = await db.execute('SELECT * FROM muzik ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/muzik', async (req, res) => {
    try {
        const { singer, song, date } = req.body;
        await db.execute({
            sql: 'INSERT INTO muzik (singer, song, date) VALUES (?, ?, ?)',
            args: [singer, song, date]
        });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/muzik/:id', async (req, res) => {
    try {
        await db.execute({
            sql: 'DELETE FROM muzik WHERE id = ?',
            args: [req.params.id]
        });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// START SERVER (if running locally)
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`🚀 Retro Server running on http://localhost:${PORT}`);
    });
}

// Export for Vercel
module.exports = app;
