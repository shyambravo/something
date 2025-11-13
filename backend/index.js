require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { upload } = require('./src/middleware/upload');
const convertRoutes = require('./src/routes/convertRoutes');
const chatRoutes = require('./src/routes/chatRoutes');

const app = express();
const port = process.env.PORT || 4000;

// Validate required environment variables (do not log secrets)
if (!process.env.ANTHROPIC_API_KEY) {
	console.warn('Warning: ANTHROPIC_API_KEY is not set. Sonnet calls will fail until configured.');
}

// Core middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
	res.json({ ok: true });
});

// API routes
app.use('/api', convertRoutes);
app.use('/api', chatRoutes);

// Simple upload test endpoint to validate file parsing middleware
app.post('/api/upload-test', upload.single('image'), (req, res) => {
	if (!req.file) {
		return res.status(400).json({ error: 'No file uploaded' });
	}
	res.json({
		fieldName: req.file.fieldname,
		originalName: req.file.originalname,
		mimeType: req.file.mimetype,
		size: req.file.size
	});
});

app.listen(port, () => {
	console.log(`Backend listening on http://localhost:${port}`);
});


