import { useState, useEffect } from 'react';
import { verifyAndSave, providers, activeProvider } from '../lib/aiKey';
import { Link } from 'react-router-dom';
import { Key, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { motion } from 'framer-motion';

const Settings = () => {
    const [provider, setProvider] = useState(activeProvider);
    const { label, url } = providers[provider];
    const [apiKey, setApiKey] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const storedKey = sessionStorage.getItem(provider + '_api_key');
        setApiKey(storedKey || '');
    }, [provider]);

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const handleSave = async () => {
        setBusy(true);
        setSaved(false);
        setError('');
        try {
            setApiKey(await verifyAndSave(apiKey, provider));
            setSaved(true);
        } catch (err) {
            setError(err.message + ' Saved key unchanged.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-8">
            <h1 className="text-3xl font-display font-bold mb-6">Settings</h1>

            <Card className="p-6 space-y-6">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <Key className="text-primary h-5 w-5" /> AI Configuration
                    </h2>
                    <p className="text-text-secondary mt-1 text-sm">
                        Choose a provider, then verify and save its key to activate it for all AI features.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    {Object.entries(providers).map(([id, info]) => (
                        <Button key={id} disabled={busy} aria-pressed={provider === id}
                            variant={provider === id ? 'primary' : 'outline'}
                            onClick={() => { setProvider(id); setSaved(false); setShowKey(false); setError(''); }}>
                            {info.label}{id === 'openrouter' ? ' · Free models' : ''}
                        </Button>
                    ))}
                </div>
                <div className="bg-surface/50 p-4 rounded-lg border border-border space-y-3">
                    <div className="flex items-center gap-2 text-warning text-sm font-medium">
                        <AlertTriangle className="h-4 w-4" /> Privacy Note
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">
                        Your API key is stored <strong>in this tab until sign-out or tab closure</strong>. It is never saved to our database.
                         {provider === 'openrouter' ? 'OpenRouter routes requests to available free model providers. Limits and data policies vary. Avoid sensitive inputs.' : 'Google processes these requests under your Gemini project’s quotas and billing.'}
                    </p>
                </div>

                <div className="space-y-3">
                    <label className="text-sm font-medium">{label} API Key</label>
                    <div className="relative">
                        <Input
                            type={showKey ? "text" : "password"}
                            placeholder={provider === 'openrouter' ? 'sk-or-…' : 'Paste your Google AI Studio key'}
                            value={apiKey}
                            autoComplete="off" disabled={busy}
                            onChange={(e) => { setApiKey(e.target.value); setSaved(false); setError(''); }}
                            className="pr-20"
                        />
                        <button
                            onClick={() => setShowKey(!showKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-primary font-medium hover:underline"
                        >
                            {showKey ? "Hide" : "Show"}
                        </button>
                    </div>
                    <p className="text-xs text-text-secondary">
                        Don't have one? <a href={url} rel="noreferrer" target="_blank" className="text-primary hover:underline">Get a {label} key</a>.
                    </p>
                </div>

                {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
                <div className="pt-4 flex flex-wrap gap-3 items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-success">
                        {saved && (
                            <motion.span
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="flex items-center gap-1"
                            >
                                <ShieldCheck className="h-4 w-4" /> {label} key verified and active
                            </motion.span>
                        )}
                    </div>
                    <Button variant="outline" disabled={busy} onClick={() => {
                        sessionStorage.removeItem(provider + '_api_key');
                        setApiKey(''); setError(''); setSaved(false);
                    }}>Remove key</Button>
                    <Button disabled={busy} onClick={handleSave}>
                        {busy ? 'Checking…' : 'Verify & Save'}
                    </Button>
                </div>
                {saved && <Link className="block text-primary underline" to="/dashboard/roadmap?new=1">Create a personalized roadmap →</Link>}
            </Card>
        </div>
    );
};

export default Settings;
