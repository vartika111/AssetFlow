// ===================================================
// AssetFlow Backend Main Entry Server (Express.js)
// ===================================================

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const apiRouter = require('./routes/api');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', apiRouter);

// Basic Ping check
app.get('/ping', (req, res) => {
  res.json({ message: 'AssetFlow ERP API is fully online and responsive.', time: new Date() });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(`[SERVER ERROR] Unhandled Exception: ${err.message}`);
  res.status(500).json({ error: 'Server experienced an internal failure.' });
});

// Start listening
app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`AssetFlow Express Server listening on Port ${PORT}`);
  console.log(`API Base Endpoints hosted at: http://localhost:${PORT}/api/`);
  console.log(`=================================================`);
});
