// routes/auth.js
const express = require('express');
const axios = require('axios');

const router = express.Router();

const TOKEN_URL = 'https://aip.baidubce.com/oauth/2.0/token';

// 简易内存缓存：key = `${apiKey}:${secretKey}` → { access_token, expiresAt }
const cache = new Map();
const keyFor = (apiKey, secretKey) => `${apiKey}:${secretKey}`;

/**
 * POST /auth/token
 * Body: { apiKey: string, secretKey: string, forceRefresh?: boolean }
 * 返回: { access_token, expires_in }
 */
router.post('/token', async (req, res) => {
  try {
    // 支持从 .env 里走默认值（可选）
    const apiKey = (req.body?.apiKey || process.env.BAIDU_API_KEY || '').trim();
    const secretKey = (req.body?.secretKey || process.env.BAIDU_SECRET_KEY || '').trim();
    const forceRefresh = !!req.body?.forceRefresh;

    if (!apiKey || !secretKey) {
      return res.status(400).json({ error: 'Missing apiKey or secretKey' });
    }

    const k = keyFor(apiKey, secretKey);
    const now = Date.now();

    // 命中缓存且未过期
    if (!forceRefresh && cache.has(k)) {
      const entry = cache.get(k);
      if (entry.expiresAt > now) {
        return res.json({
          access_token: entry.access_token,
          expires_in: Math.max(0, Math.floor((entry.expiresAt - now) / 1000)),
        });
      }
    }

    // 向百度换取 access_token
    const { data } = await axios.get(TOKEN_URL, {
      params: {
        grant_type: 'client_credentials',
        client_id: apiKey,
        client_secret: secretKey,
      },
      timeout: 10000,
    });

    if (!data?.access_token || !data?.expires_in) {
      return res.status(502).json({ error: 'No access_token in response', detail: data });
    }

    // 预留 60 秒缓冲，避免即将过期
    const ttlSec = Math.max(0, Number(data.expires_in) - 60);
    const expiresAt = now + ttlSec * 1000;

    cache.set(k, { access_token: String(data.access_token), expiresAt });

    return res.json({ access_token: String(data.access_token), expires_in: Number(data.expires_in) });
  } catch (err) {
    const status = err.response?.status || 500;
    const detail = err.response?.data || err.message;
    console.error('Auth proxy error:', detail);
    return res.status(status === 200 ? 500 : status).json({ error: 'Auth proxy error', detail });
  }
});

module.exports = router;
