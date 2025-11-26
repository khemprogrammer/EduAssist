import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import pkg from 'pg';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import multer from 'multer';

const { Pool } = pkg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// PostgreSQL connection pool
const pool = new Pool({
    user: 'postgres', // Replace with your PostgreSQL username
    host: 'localhost',
    database: 'eduassist_db', // Replace with your database name
    password: 'root', // Replace with your PostgreSQL password
    port: 5432,
});

// Connect to PostgreSQL and create tables if they don't exist
async function initializeDatabase() {
    let client;
    try {
        client = await pool.connect();
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                first_name VARCHAR(255) NOT NULL,
                last_name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                mobile_number VARCHAR(20),
                password VARCHAR(255) NOT NULL,
                is_superuser BOOLEAN DEFAULT FALSE
            );
        `);
        console.log('Users table ensured to exist.');

        await client.query(`
            CREATE TABLE IF NOT EXISTS reviews (
                id SERIAL PRIMARY KEY,
                reviewer_name VARCHAR(255) NOT NULL,
                review_message TEXT NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('Reviews table ensured to exist.');

        await client.query(`
            CREATE TABLE IF NOT EXISTS contact_messages (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL,
                subject VARCHAR(255),
                message TEXT NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('Contact messages table ensured to exist.');

        await client.query(`
            CREATE TABLE IF NOT EXISTS orders (
                id SERIAL PRIMARY KEY,
                deadline VARCHAR(255) NOT NULL,
                academic_level VARCHAR(255) NOT NULL,
                subject VARCHAR(255) NOT NULL,
                project_name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL,
                instructions TEXT NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('Orders table ensured to exist.');

        await client.query(`
            CREATE TABLE IF NOT EXISTS samples (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                subject VARCHAR(255),
                level VARCHAR(255),
                description TEXT,
                file_path VARCHAR(1024) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('Samples table ensured to exist.');

        const uploadDir = path.join(__dirname, 'uploads', 'samples');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Error initializing database or starting server:', err.stack);
        process.exit(1);
    } finally {
        if (client) {
            client.release();
        }
    }
}

initializeDatabase();

const samplesUploadDir = path.join(__dirname, 'uploads', 'samples');
const storage = multer.diskStorage({
    destination: samplesUploadDir,
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
        cb(null, `${Date.now()}_${base}${ext}`);
    }
});
const upload = multer({ storage });

// API to submit a review
app.post('/api/reviews', async (req, res) => {
    const { reviewerName, reviewMessage } = req.body;

    console.log('Received review submission:', req.body);

    if (!reviewerName || !reviewMessage) {
        return res.status(400).json({ message: 'Reviewer name and message are required' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO reviews (reviewer_name, review_message) VALUES ($1, $2) RETURNING id',
            [reviewerName, reviewMessage]
        );
        console.log('Review insert result:', result.rows[0]);
        res.status(201).json({ message: 'Review submitted successfully', reviewId: result.rows[0].id });
    } catch (error) {
        console.error('Error submitting review:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// API to submit a contact message
app.post('/api/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ message: 'Name, email, and message are required' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO contact_messages (name, email, subject, message) VALUES ($1, $2, $3, $4) RETURNING id',
            [name, email, subject, message]
        );
        res.status(201).json({ message: 'Message sent successfully', messageId: result.rows[0].id });
    } catch (error) {
        console.error('Error submitting contact message:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// API to submit an order
app.post('/api/submit-order', async (req, res) => {
    const { deadline, academicLevel, subject, projectName, email, instructions } = req.body;

    if (!deadline || !academicLevel || !subject || !projectName || !email || !instructions) {
        return res.status(400).json({ message: 'All order fields are required' });
    }

    let client;
    try {
        console.log('Received order submission:', req.body);
        client = await pool.connect();
        const result = await client.query(
            'INSERT INTO orders(deadline, academic_level, subject, project_name, email, instructions) VALUES($1, $2, $3, $4, $5, $6) RETURNING *;',
            [deadline, academicLevel, subject, projectName, email, instructions]
        );
        console.log('Order insert result:', result.rows[0]);
        res.status(201).json({ message: 'Order submitted successfully', order: result.rows[0] });
    } catch (err) {
        console.error('Error submitting order:', err.stack);
        res.status(500).json({ error: 'Internal Server Error' });
    } finally {
        if (client) {
            client.release();
        }
    }
});

app.post('/api/samples', upload.single('file'), async (req, res) => {
    try {
        const isSuper = req.headers['x-is-superuser'];
        if (isSuper !== 'true') {
            return res.status(403).json({ message: 'Forbidden' });
        }
        const { title, subject, level, description } = req.body;
        if (!title || !req.file) {
            return res.status(400).json({ message: 'Title and file are required' });
        }
        const relPath = path.join('uploads', 'samples', req.file.filename);
        const result = await pool.query(
            'INSERT INTO samples (title, subject, level, description, file_path, file_name) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
            [title, subject || null, level || null, description || null, relPath, req.file.originalname]
        );
        res.status(201).json({ id: result.rows[0].id, message: 'Sample uploaded' });
    } catch (error) {
        console.error('Error uploading sample:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/samples', async (req, res) => {
    try {
        const result = await pool.query('SELECT id, title, subject, level, description, file_path, created_at FROM samples ORDER BY created_at DESC');
        const rows = result.rows.map(r => ({
            id: r.id,
            title: r.title,
            subject: r.subject,
            level: r.level,
            description: r.description,
            file_url: `/${r.file_path.replace(/\\/g, '/')}`,
            download_url: `/api/samples/${r.id}/download`,
            created_at: r.created_at
        }));
        res.status(200).json(rows);
    } catch (error) {
        console.error('Error fetching samples:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/samples/:id/download', async (req, res) => {
    try {
        const id = req.params.id;
        const result = await pool.query('SELECT file_path, file_name FROM samples WHERE id = $1', [id]);
        const row = result.rows[0];
        if (!row) {
            return res.status(404).json({ message: 'Not found' });
        }
        const abs = path.join(__dirname, row.file_path);
        res.download(abs, row.file_name);
    } catch (error) {
        console.error('Error downloading sample:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Global error handling for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    // Application specific logging, throwing an error, or other logic here
});

// Global error handling for uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    // Application specific logging, throwing an error, or other logic here
    process.exit(1); // Exit with a failure code
});

// API Routes

// Basic test route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// User registration
app.post('/api/register', async (req, res) => {
    const { firstName, lastName, email, mobileNumber, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (first_name, last_name, email, mobile_number, password) VALUES ($1, $2, $3, $4, $5) RETURNING id',
            [firstName, lastName, email, mobileNumber, hashedPassword]
        );
        res.status(201).json({ message: 'User registered successfully', userId: result.rows[0].id });
    } catch (error) {
        console.error('Error during registration:', error);
        if (error.code === '23505') { // Unique violation error code
            return res.status(409).json({ message: 'Email already registered' });
        }
        res.status(500).json({ message: 'Internal server error' });
    }
});

// User login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        res.status(200).json({ message: 'Login successful', user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, is_superuser: user.is_superuser } });
    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get all users (for superuser or admin)
app.get('/api/users', async (req, res) => {
    try {
        const result = await pool.query('SELECT id, first_name, last_name, email, mobile_number, is_superuser FROM users');
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Create superuser
app.post('/api/create-superuser', async (req, res) => {
    console.log('Received request for /api/create-superuser');
    const { firstName, lastName, email, mobileNumber, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (first_name, last_name, email, mobile_number, password, is_superuser) VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING id',
            [firstName, lastName, email, mobileNumber, hashedPassword]
        );
        res.status(201).json({ message: 'Superuser created successfully', userId: result.rows[0].id });
    } catch (error) {
        console.error('Error creating superuser:', error);
        if (error.code === '23505') { // Unique violation error code
            return res.status(409).json({ message: 'Email already exists' });
        }
        res.status(500).json({ message: 'Internal server error' });
    }
});

// API to get all reviews
app.get('/api/reviews', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM reviews ORDER BY created_at DESC');
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// API to get all contact messages
app.get('/api/contact', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error fetching contact messages:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// API to get all orders
app.get('/api/orders', async (req, res) => {
    let client;
    try {
        client = await pool.connect();
        const result = await client.query('SELECT * FROM orders ORDER BY created_at DESC');
        res.status(200).json(result.rows);
    } catch (err) {
        console.error('Error fetching orders:', err.stack);
        res.status(500).json({ error: 'Internal Server Error' });
    } finally {
        if (client) {
            client.release();
        }
    }
});

app.use(express.static(path.join(__dirname)));
