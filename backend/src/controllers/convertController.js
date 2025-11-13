const { generateHtmlFromImageBuffer } = require('../services/openaiService');

async function handleConvertImage(req, res) {
	try {
		if (!req.file) {
			return res.status(400).json({ error: 'Image file is required (field name: image)' });
		}
		const { buffer, mimetype } = req.file;
		const result = await generateHtmlFromImageBuffer(buffer, mimetype);
		return res.json(result);
	} catch (err) {
		return res.status(500).json({ error: 'Failed to generate HTML from image', details: err.message });
	}
}

module.exports = {
	handleConvertImage
};


