require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
// CORS: allow configured frontend, Render domains, and localhost for dev
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (origin.endsWith('.onrender.com') || origin.includes('localhost')) return cb(null, true);
    if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL) return cb(null, true);
    cb(null, true); // permissive for MVP demos
  },
}));
app.use(morgan('dev'));
app.use(express.json());

// Database setup
const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, 'data.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
app.locals.db = db;

// Initialize database schema and seed data
const { initializeDatabase } = require('./models/schema');
const { seedDatabase } = require('./models/seed');
initializeDatabase(db);
seedDatabase(db);

// Static file serving for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
const authRoutes = require('./routes/auth');
const orderRoutes = require('./routes/orders');
const consolidationRoutes = require('./routes/consolidation');
const invoiceRoutes = require('./routes/invoices');
const documentRoutes = require('./routes/documents');
const discrepancyRoutes = require('./routes/discrepancies');
const adminRoutes = require('./routes/admin');

app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/consolidation', consolidationRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/discrepancies', discrepancyRoutes);
app.use('/api/admin', adminRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
