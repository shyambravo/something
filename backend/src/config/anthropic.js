const config = {
	apiKey: process.env.ANTHROPIC_API_KEY,
	version: process.env.ANTHROPIC_API_VERSION || '2023-06-01',
	model: process.env.ANTHROPIC_MODEL || 'sonnet-4.5',
	baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'
};

module.exports = config;


