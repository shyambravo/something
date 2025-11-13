const config = {
	apiKey: process.env.OPENAI_API_KEY,
	model: process.env.OPENAI_MODEL || 'gpt-5',
	baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com'
};

module.exports = config;


