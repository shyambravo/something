const { CONVERSION_PROMPT } = require('../config/promptTemplate');
const { apiKey, model, baseUrl } = require('../config/openai');

function dataUrlFromImage(buffer, mimeType) {
	const mediaType = mimeType || 'image/png';
	const base64 = buffer.toString('base64');
	return `data:${mediaType};base64,${base64}`;
}

function extractOutputText(apiResponse) {
	// Prefer top-level output_text if present
	if (typeof apiResponse?.output_text === 'string') {
		const t = apiResponse.output_text.trim();
		if (t) return t;
	}
	// Concatenate any text blocks across output items
	const parts = [];
	if (Array.isArray(apiResponse?.output)) {
		for (const item of apiResponse.output) {
			if (Array.isArray(item?.content)) {
				for (const block of item.content) {
					const txt = typeof block?.text === 'string' ? block.text.trim() : '';
					if (txt) parts.push(txt);
				}
			} else if (typeof item?.text === 'string' && item.text.trim()) {
				parts.push(item.text.trim());
			}
		}
	}
	return parts.join('\n').trim();
}

async function callOpenAIChatCompletions(payload) {
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}
	const res = await fetch(`${baseUrl}/v1/chat/completions`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			authorization: `Bearer ${apiKey}`
		},
		body: JSON.stringify(payload)
	});
	if (!res.ok) {
		const errText = await res.text().catch(() => '');
		throw new Error(`OpenAI API error: ${res.status} ${res.statusText} ${errText}`);
	}
	return await res.json();
}

async function callOpenAIResponses(payload) {
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}
	const res = await fetch(`${baseUrl}/v1/responses`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			authorization: `Bearer ${apiKey}`
		},
		body: JSON.stringify(payload)
	});
	if (!res.ok) {
		const errText = await res.text().catch(() => '');
		throw new Error(`OpenAI API error: ${res.status} ${res.statusText} ${errText}`);
	}
	return await res.json();
}

async function callOpenAIResponsesStream(payload) {
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}
	const res = await fetch(`${baseUrl}/v1/responses`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			accept: 'text/event-stream',
			authorization: `Bearer ${apiKey}`
		},
		body: JSON.stringify({ ...payload, stream: true })
	});
	if (!res.ok) {
		const errText = await res.text().catch(() => '');
		throw new Error(`OpenAI API error: ${res.status} ${res.statusText} ${errText}`);
	}
	const reader = res.body.getReader();
	const decoder = new TextDecoder('utf-8');
	let buffer = '';
	let aggregated = '';

	function handleChunk(chunk) {
		const lines = chunk.split('\n');
		let eventName = '';
		let dataStr = '';
		for (const line of lines) {
			if (line.startsWith('event:')) eventName = line.slice(6).trim();
			else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
		}
		if (!dataStr || dataStr === '[DONE]') return;
		try {
			const data = JSON.parse(dataStr);
			if (eventName.includes('output_text.delta')) {
				const delta = data?.delta ?? data?.text ?? data?.output_text?.delta;
				if (typeof delta === 'string') aggregated += delta;
			} else if (!eventName && typeof data?.output_text === 'string') {
				aggregated += data.output_text;
			}
		} catch {}
	}

	while (true) {
		const { value, done } = await reader.read();
		if (done) break;
		buffer += decoder.decode(value, { stream: true });
		let sep;
		while ((sep = buffer.indexOf('\n\n')) !== -1) {
			const chunk = buffer.slice(0, sep).trim();
			buffer = buffer.slice(sep + 2);
			if (chunk) handleChunk(chunk);
		}
	}
	return aggregated.trim();
}

async function generateHtmlFromImageBuffer(imageBuffer, mimeType) {
	const imageDataUrl = dataUrlFromImage(imageBuffer, mimeType);
	const payload = {
		model,
		max_output_tokens: 4096,
		input: [
			{
				role: 'system',
				content: [{ type: 'input_text', text: CONVERSION_PROMPT }]
			},

			{
				role: 'user',
				content: [
					{ type: 'input_text', text: CONVERSION_PROMPT },
					{ type: 'input_image', image_url: imageDataUrl }
				]
			}
		]
	};
	// Stream first
	let html = await callOpenAIResponsesStream(payload).catch(() => '');
	// Fallback to non-streaming
	if (!html) {
		const data = await callOpenAIResponses(payload);
		html = extractOutputText(data);
	}
	// Fallback to chat.completions if Responses returned nothing
	if (!html) {
		const fallback = {
			model,
			max_completion_tokens: 4096,
			messages: [
				{
					role: 'system',
					content:
						'You are an expert virtual architecture simulator that outputs only runnable HTML with inline CSS and JS. Keep it simple and maintain dimensional ratios.'
				},
				{
					role: 'user',
					content: [
						{ type: 'text', text: CONVERSION_PROMPT },
						{ type: 'image_url', image_url: { url: imageDataUrl } }
					]
				}
			]
		};
		data = await callOpenAIChatCompletions(fallback);
		html =
			data?.choices?.[0]?.message?.content?.toString?.() ||
			(data?.choices?.[0]?.message?.content ?? '');
	}
	return { html, model };
}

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
				content: turn.user
			});
		}
		if (turn && typeof turn.AI === 'string' && turn.AI.trim().length > 0) {
			messages.push({
				role: 'assistant',
				content: turn.AI
			});
		}
	}
	return messages;
}

async function generateHtmlFromChat(imageBuffer, mimeType, rawHistory) {
	const history = normalizeHistory(rawHistory);
	const priorMessages = historyToMessages(history);
	const lastUserText = [...history]
		.reverse()
		.find((t) => t && typeof t.user === 'string' && t.user.trim().length > 0)?.user;

	const imageDataUrl = dataUrlFromImage(imageBuffer, mimeType);
	const finalUserContent = [
		{ type: 'input_text', text: lastUserText ? `${CONVERSION_PROMPT}\n\nUser instruction: ${lastUserText}` : CONVERSION_PROMPT },
		{ type: 'input_image', image_url: imageDataUrl }
	];

	const payload = {
		model,
		max_output_tokens: 4096,
		input: [
			{
				role: 'system',
				content: [{ type: 'input_text', text: 'You are an expert virtual architecture simulator that outputs only runnable HTML with inline CSS and JS. Keep it simple and maintain dimensional ratios.' }]
			},
			...priorMessages.map((m) => ({
				role: m.role,
				content: [{
					type: 'input_text',
					text: typeof m.content === 'string' ? m.content : String(m.content)
				}]
			})),
			{ role: 'user', content: finalUserContent }
		]
	};
	let data = await callOpenAIResponses(payload);
	let html = extractOutputText(data);
	if (!html) {
		const fallback = {
			model,
			max_completion_tokens: 4096,
			messages: [
				{
					role: 'system',
					content:
						'You are an expert virtual architecture simulator that outputs only runnable HTML with inline CSS and JS. Keep it simple and maintain dimensional ratios.'
				},
				...priorMessages,
				{
					role: 'user',
					content: [
						{ type: 'text', text: lastUserText ? `${CONVERSION_PROMPT}\n\nUser instruction: ${lastUserText}` : CONVERSION_PROMPT },
						{ type: 'image_url', image_url: { url: imageDataUrl } }
					]
				}
			]
		};
		data = await callOpenAIChatCompletions(fallback);
		html =
			data?.choices?.[0]?.message?.content?.toString?.() ||
			(data?.choices?.[0]?.message?.content ?? '');
	}
	return { html, model };
}

module.exports = {
	generateHtmlFromImageBuffer,
	generateHtmlFromChat
};


