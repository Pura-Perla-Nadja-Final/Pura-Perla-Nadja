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

function isValidItems(items) {
  return (
    Array.isArray(items) &&
    items.length > 0 &&
    items.every(
      (item) =>
        Number.isInteger(item.product_id) &&
        item.product_id > 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        item.options &&
        typeof item.options === 'object'
    )
  );
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Само POST барања се поддржани.' });
  }

  const bridgeUrl = process.env.PURA_PERLA_CART_BRIDGE_URL;
  const bridgeToken = process.env.PURA_PERLA_CART_BRIDGE_TOKEN;
  if (!bridgeUrl || !bridgeToken) {
    return jsonResponse(503, {
      error:
        'Интеграцијата со кошничката не е активна. Pura Perla администраторот мора да обезбеди одобрен cart bridge endpoint и серверски токен.'
    });
  }

  let request;
  try {
    request = JSON.parse(event.body || '{}');
  } catch (error) {
    return jsonResponse(400, { error: 'Невалидно JSON барање.' });
  }

  if (!isValidItems(request.items)) {
    return jsonResponse(400, { error: 'Невалидна листа на производи.' });
  }

  try {
    const bridgeResponse = await fetch(bridgeUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bridgeToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ items: request.items })
    });
    const payload = await bridgeResponse.json();
    if (!bridgeResponse.ok || payload.success !== true) {
      return jsonResponse(502, {
        error:
          payload.error ||
          'Pura Perla cart bridge не успеа да ги додаде производите.'
      });
    }
    return jsonResponse(200, { success: true });
  } catch (error) {
    return jsonResponse(502, {
      error:
        error.message ||
        'Pura Perla cart bridge не беше достапен. Ниту еден производ не беше додаден.'
    });
  }
};
