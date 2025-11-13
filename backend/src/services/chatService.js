const { CONVERSION_PROMPT } = require('../config/promptTemplate');
const { apiKey, version, model, baseUrl } = require('../config/anthropic');

function normalizeHistory(rawHistory) {
	if (!rawHistory) return [];
	if (typeof rawHistory === 'string') {
		try {
			return JSON.parse(rawHistory);
		} catch {
			return [];
		}
	}
	if (Array.isArray(rawHistory)) return rawHistory;
	return [];
}

function historyToMessages(history) {
	const messages = [];
	for (const turn of history) {
		if (turn && typeof turn.user === 'string' && turn.user.trim().length > 0) {
			messages.push({
				role: 'user',
				content: [{ type: 'text', text: turn.user }]
			});
		}
		if (turn && typeof turn.AI === 'string' && turn.AI.trim().length > 0) {
			messages.push({
				role: 'assistant',
				content: [{ type: 'text', text: turn.AI }]
			});
		}
	}
	return messages;
}

async function generateHtmlFromChat(imageBuffer, mimeType, rawHistory) {
	if (!apiKey) {
		throw new Error('ANTHROPIC_API_KEY is not configured');
	}
	const history = normalizeHistory(rawHistory);
	const priorMessages = historyToMessages(history);
	const lastUserText = [...history]
		.reverse()
		.find((t) => t && typeof t.user === 'string' && t.user.trim().length > 0)?.user;

	const imageBase64 = imageBuffer.toString('base64');
	const finalUserContent = [
		{
			type: 'text',
			text: lastUserText
				? `${CONVERSION_PROMPT}\n\nUser instruction: ${lastUserText}`
				: CONVERSION_PROMPT
		},
		{
			type: 'input_image',
			source: {
				type: 'base64',
				media_type: mimeType || 'image/png',
				data: imageBase64
			}
		}
	];

	const body = {
		model,
		max_output_tokens: 4096,
		temperature: 0.2,
		messages: [...priorMessages, { role: 'user', content: finalUserContent }]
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
	generateHtmlFromChat
};


