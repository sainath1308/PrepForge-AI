import api from './api';

export async function verifyAndSave(raw) {
    const key = raw.trim().replace(/^Bearer\s+/i, '').trim();
    if (!/^gsk_[a-zA-Z0-9_-]+$/.test(key)) {
        throw new Error('Paste only the full gsk_ secret, without quotes, spaces or masked characters.');
    }
    let result;
    try {
        result = await api.post('/roadmap/verify-key', {}, {
            headers: { 'x-groq-api-key': key }
        });
    } catch (err) {
        if ([401, 403].includes(err.response?.status)) {
            throw new Error('Your PrepForge session expired. Sign out and log back in.');
        }
        const detail = err.response?.data?.detail;
        throw new Error(typeof detail === 'string' ? detail : 'Verification failed. Check your connection and retry.');
    }
    if (result.data?.available !== true) {
        throw new Error('Groq did not list GPT-OSS 120B for this project. Check model access.');
    }
    try {
        localStorage.setItem('groq_api_key', key);
    } catch {
        throw new Error('Allow browser storage to save the verified key.');
    }
    return key;
}
