// Copyright (c) 2026 John Tarnaras

const express = require('express');
const mariadb = require('mariadb');
const path = require('path');

const app = express();
const port = 911;

// Parse URL-encoded bodies (as sent by HTML forms)
app.use(express.urlencoded({ extended: true }));
// Parse JSON bodies (as sent by API clients)
app.use(express.json());

// Serve static files from the current directory (for assets, if any)
app.use(express.static(path.join(__dirname)));

// Serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Database pool
const pool = mariadb.createPool({
    host: process.env.DB_HOST || 'db', 
    user: process.env.DB_USER || 'admin', 
    password: process.env.DB_PASSWORD || '2106615360@ic!',
    database: process.env.DB_NAME || 'guest_db',
    connectionLimit: 5
});

app.post('/submit', async (req, res) => {
    const { first_name, last_name, checkin_date, checkin_time, signature_data } = req.body;
    let conn;
    try {
        conn = await pool.getConnection();
        const query = 'INSERT INTO guests (first_name, last_name, checkin_date, checkin_time, status, signature_data) VALUES (?, ?, ?, ?, ?, ?)';
        await conn.query(query, [first_name, last_name, checkin_date, checkin_time, 'checked-in', signature_data]);
        res.send(`
            <div style="font-family: sans-serif; text-align: center; padding: 50px;">
                <h2 style="color: #333;">Check-In Successful!</h2>
                <a href="/" style="display: inline-block; margin-top: 20px; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px;">Go Back</a>
            </div>
        `);
    } catch (err) {
        console.error(err);
        res.status(500).send('An error occurred during check-in: ' + err.message);
    } finally {
        if (conn) conn.release(); // release to pool
    }
});

app.get('/users', (req, res) => {
    res.sendFile(path.join(__dirname, 'users.html'));
});

app.get('/checkout', (req, res) => {
    res.sendFile(path.join(__dirname, 'checkout.html'));
});

app.post('/api/guests/:id/checkout', async (req, res) => {
    let conn;
    try {
        conn = await pool.getConnection();
        const guestId = req.params.id;
        const checkoutTime = new Date().toTimeString().slice(0, 8); // 'HH:MM:SS'
        const query = "UPDATE guests SET status = 'checked-out', checkout_time = ? WHERE id = ? AND status = 'checked-in'";
        const result = await conn.query(query, [checkoutTime, guestId]);
        if (result.affectedRows > 0) {
            res.json({ success: true });
        } else {
            res.json({ success: false, message: 'Guest not found or already checked out' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database update failed' });
    } finally {
        if (conn) conn.release();
    }
});

app.post('/api/guests/checkout-by-name', async (req, res) => {
    let conn;
    try {
        conn = await pool.getConnection();
        const { first_name, last_name } = req.body;
        const checkoutTime = new Date().toTimeString().slice(0, 8);
        const query = "UPDATE guests SET status = 'checked-out', checkout_time = ? WHERE first_name = ? AND last_name = ? AND status = 'checked-in'";
        const result = await conn.query(query, [checkoutTime, first_name, last_name]);
        if (result.affectedRows > 0) {
            res.json({ success: true });
        } else {
            res.json({ success: false, message: 'We could not find an active Check-In with that name.' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database update failed' });
    } finally {
        if (conn) conn.release();
    }
});

app.get('/api/guests', async (req, res) => {
    let conn;
    try {
        const { search, startDate, endDate } = req.query;
        let query = 'SELECT * FROM guests WHERE 1=1';
        let params = [];
        
        if (search) {
            query += ' AND (first_name LIKE ? OR last_name LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }
        if (startDate) {
            query += ' AND checkin_date >= ?';
            params.push(startDate);
        }
        if (endDate) {
            query += ' AND checkin_date <= ?';
            params.push(endDate);
        }
        
        query += ' ORDER BY checkin_date DESC, id DESC';
        
        conn = await pool.getConnection();
        const rows = await conn.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database query failed' });
    } finally {
        if (conn) conn.release();
    }
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
