const ALLOWED_QUESTION_IDS = [
  'skinType',
  'afterWash',
  'sensitivity',
  'problems',
  'blackheads',
  'acne',
  'dehydration',
  'seasons',
  'spf',
  'texture',
  'routineTime'
];

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(body)
  };
}

function parseOpenAiContent(response) {
  const content = response && response.choices && response.choices[0]
    ? response.choices[0].message.content
    : '';
  return JSON.parse(content);
}

function normalizeObservations(payload) {
  if (!payload || !Array.isArray(payload.observations)) {
    throw new Error('AI сервисот не врати валидна JSON структура.');
  }

  return payload.observations
    .slice(0, 6)
    .map((rawObservation) => {
      const observation = rawObservation || {};
      const questionId = ALLOWED_QUESTION_IDS.includes(observation.questionId)
        ? observation.questionId
        : null;
      const isUncertain = observation.certainty === 'uncertain' || !questionId;
      return {
        label:
          typeof observation.label === 'string'
            ? observation.label.slice(0, 80)
            : 'Визуелна забелешка',
        detail:
          typeof observation.detail === 'string'
            ? observation.detail.slice(0, 240)
            : 'Не може да се утврди со сигурност.',
        questionId,
        certainty: isUncertain ? 'uncertain' : 'suggested'
      };
    })
    .filter((observation) => observation.label && observation.detail);
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Само POST барања се поддржани.' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return jsonResponse(503, {
      error:
        'AI интеграцијата не е конфигурирана. Потребен е OPENAI_API_KEY во серверската средина.'
    });
  }

  let request;
  try {
    request = JSON.parse(event.body || '{}');
  } catch (error) {
    return jsonResponse(400, { error: 'Невалидно JSON барање.' });
  }

  const imageDataUrl = request.imageDataUrl;
  if (
    typeof imageDataUrl !== 'string' ||
    !/^data:image\/(jpeg|png|webp);base64,/i.test(imageDataUrl)
  ) {
    return jsonResponse(400, { error: 'Потребна е JPEG, PNG или WebP фотографија.' });
  }

  const prompt =
    'Ти си визуелен AI асистент за нега на кожа. Анализирај ја само фотографијата. ' +
    'Дај само внимателни, не-медицински забелешки за видлив сјај, видлива суваст, ' +
    'видливо црвенило, видливи неправилности, видлива нерамномерна текстура и области ' +
    'коишто бараат потврда. Никогаш не дијагностицирај акни, екцем, росацеи или други ' +
    'состојби. Не тврди медицинска точност. Ако не можеш да утврдиш нешто, стави ' +
    'certainty=\"uncertain\" и кажи дека не може да се утврди. ' +
    'За секоја забелешка избери најмногу едно questionId од оваа точна листа: ' +
    ALLOWED_QUESTION_IDS.join(', ') + '. ' +
    'Користи точно овие оригинални прашања: ' +
    'skinType - Како би го опишале вашиот тип на кожа?; ' +
    'afterWash - Како се чувствува вашата кожа по миење на лицето?; ' +
    'sensitivity - Како би ја опишале чувствителноста на вашата кожа?; ' +
    'problems - Кои се вашите главни проблеми со кожата?; ' +
    'blackheads - Дали имате проблем со затнати пори и црнки?; ' +
    'acne - Доколку имате акни; ' +
    'dehydration - Дали чувствувате дека вашата кожа е дехидрирана?; ' +
    'seasons - Како реагира вашата кожа на временските промени?; ' +
    'spf - Дали секојдневно користите крема со SPF?; ' +
    'texture - Каква текстура на производи преферирате?; ' +
    'routineTime - Колку време сакате да посветувате на дневната нега?; ' +
    'Не измислувај прашања и не користи други IDs. ' +
    'Врати само JSON објект со observations, каде секоја забелешка има label, detail, ' +
    'questionId и certainty (suggested или uncertain). Сите текстови мора да бидат на македонски.';

  try {
    const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        store: false,
        response_format: { type: 'json_object' },
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content:
              'Одговарај само со JSON. Не дијагностицирај и не тврди медицинска точност.'
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: imageDataUrl, detail: 'low' }
              }
            ]
          }
        ]
      })
    });

    const rawResponse = await openAiResponse.json();
    if (!openAiResponse.ok) {
      const providerMessage =
        rawResponse.error && rawResponse.error.message
          ? rawResponse.error.message
          : 'AI сервисот не успеа да ја обработи фотографијата.';
      return jsonResponse(502, { error: providerMessage });
    }

    const parsed = parseOpenAiContent(rawResponse);
    const observations = normalizeObservations(parsed);
    return jsonResponse(200, { observations });
  } catch (error) {
    return jsonResponse(502, {
      error:
        error.message ||
        'AI анализата не беше завршена. Продолжете со прашалникот без фотографија.'
    });
  }
};
