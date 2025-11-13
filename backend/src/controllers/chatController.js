const { generateHtmlFromChat } = require('../services/openaiService');

async function handleChat(req, res) {
	try {
		if (!req.file) {
			return res.status(400).json({ error: 'Image file is required (field name: image)' });
		}
		const { buffer, mimetype } = req.file;
		const { history } = req.body;
		const result = await generateHtmlFromChat(buffer, mimetype, history);
		return res.json(result);
	} catch (err) {
		return res.status(500).json({ error: 'Failed to generate HTML from chat + image', details: err.message });
	}
}

module.exports = {
	handleChat
};


