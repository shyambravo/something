const { CONVERSION_PROMPT } = require('../config/promptTemplate');
const { apiKey, version, model, baseUrl } = require('../config/anthropic');

function buildContentBlocks(promptText, imageBase64, mimeType) {
	return [
		{ type: 'text', text: promptText },
		{
			type: 'input_image',
			source: {
				type: 'base64',
				media_type: mimeType || 'image/png',
				data: imageBase64
			}
		}
	];
}

async function generateHtmlFromImageBuffer(imageBuffer, mimeType) {
	if (!apiKey) {
		throw new Error('ANTHROPIC_API_KEY is not configured');
	}
	const imageBase64 = imageBuffer.toString('base64');
	const body = {
		model,
		max_output_tokens: 4096,
		temperature: 0.2,
		messages: [
			{
				role: 'user',
				content: buildContentBlocks(CONVERSION_PROMPT, imageBase64, mimeType)
			}
		]
	};

	const res = await fetch(`${baseUrl}/v1/messages`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			'anthropic-version': version,
			'x-api-key': apiKey
		},
		body: JSON.stringify(body)
	});

	if (!res.ok) {
		const errText = await res.text().catch(() => '');
		throw new Error(`Anthropic API error: ${res.status} ${res.statusText} ${errText}`);
	}

	const data = await res.json();
	// Concatenate all text blocks
	const text = (data.content || [])
		.filter((b) => b.type === 'text' && typeof b.text === 'string')
		.map((b) => b.text)
		.join('\n')
		.trim();

	return {
		html: text,
		model
	};
}

module.exports = {
	generateHtmlFromImageBuffer
};


