import api from './api';

export async function verifyAndSave(raw) {
    const key = raw.trim().replace(/^Bearer\s+/i, '').trim();
    if (!/^[A-Za-z0-9_.-]{16,}$/.test(key) || key.startsWith('gsk_') || key.includes('...')) {
        throw new Error('Paste the full Gemini API key from Google AI Studio, without quotes.');
    }
    let result;
    try {
        result = await api.post('/roadmap/verify-key', {}, {
            headers: { 'x-gemini-api-key': key }
        });
    } catch (err) {
        if ([401, 403].includes(err.response?.status)) {
            throw new Error('Your PrepForge session expired. Sign out and log back in.');
        }
        const detail = err.response?.data?.detail;
        throw new Error(typeof detail === 'string' ? detail : 'Verification failed. Check your connection and retry.');
    }
    if (result.data?.available !== true) {
        throw new Error('Gemini did not list the configured Gemini model for this project. Check model access.');
    }
    try {
        sessionStorage.setItem('gemini_api_key', key);
    } catch {
        throw new Error('Allow browser storage to save the verified key.');
    }
    return key;
}
