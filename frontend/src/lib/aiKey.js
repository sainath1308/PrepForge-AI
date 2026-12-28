import api from './api';

export const providers = {
    openrouter: { label: 'OpenRouter', url: 'https://openrouter.ai/settings/keys' },
    gemini: { label: 'Gemini', url: 'https://aistudio.google.com/apikey' }
};

export function activeProvider() {
    return sessionStorage.getItem('ai_provider') === 'gemini' ? 'gemini' : 'openrouter';
}

export function aiHeaders() {
    const provider = activeProvider();
    const key = sessionStorage.getItem(provider + '_api_key');
    return key ? { ['x-' + provider + '-api-key']: key } : {};
}

export async function verifyAndSave(raw, provider) {
    const key = raw.trim().replace(/^Bearer\s+/i, '').trim();
    if (!/^[A-Za-z0-9_.-]{16,}$/.test(key) || key.includes('...') || key.startsWith('gsk_')
        || (provider === 'openrouter' ? !key.startsWith('sk-or-') : key.startsWith('sk-'))) {
        throw new Error('Paste the complete ' + providers[provider].label + ' key for this provider.');
    }
    let result;
    try {
        result = await api.post('/roadmap/verify-key', {}, {
            headers: { ['x-' + provider + '-api-key']: key }
        });
    } catch (err) {
        if ([401, 403].includes(err.response?.status)) {
            throw new Error('Your PrepForge session expired. Sign out and log back in.');
        }
        const detail = err.response?.data?.detail;
        throw new Error(typeof detail === 'string' ? detail : 'Verification failed. Check your connection and retry.');
    }
    if (result.data?.available !== true) throw new Error('Check the key and model access.');
    sessionStorage.setItem(provider + '_api_key', key);
    sessionStorage.setItem('ai_provider', provider);
    return key;
}
