import { useState, useEffect } from 'react';
import { verifyAndSave } from '../lib/geminiKey';
import { Key, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { motion } from 'framer-motion';

const Settings = () => {
    const [apiKey, setApiKey] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const storedKey = sessionStorage.getItem('gemini_api_key');
        if (storedKey) setApiKey(storedKey);
    }, []);

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const handleSave = async () => {
        setBusy(true);
        setSaved(false);
        setError('');
        try {
            setApiKey(await verifyAndSave(apiKey));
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
                        To enable truly dynamic roadmap generation, please provide your Gemini API Key.
                    </p>
                </div>

                <div className="bg-surface/50 p-4 rounded-lg border border-border space-y-3">
                    <div className="flex items-center gap-2 text-warning text-sm font-medium">
                        <AlertTriangle className="h-4 w-4" /> Privacy Note
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">
                        Your API key is stored <strong>in this tab until sign-out or tab closure</strong>. It is never saved to our database.
                        The backend sends your key and AI inputs to Google. Avoid sensitive data. Usage is subject to your Google project’s quotas and billing.
                    </p>
                </div>

                <div className="space-y-3">
                    <label className="text-sm font-medium">Gemini API Key</label>
                    <div className="relative">
                        <Input
                            type={showKey ? "text" : "password"}
                            placeholder="Paste your Google AI Studio key"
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
                        Don't have one? <a href="https://aistudio.google.com/apikey" target="_blank" className="text-primary hover:underline">Get a Gemini key</a>.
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
                                <ShieldCheck className="h-4 w-4" /> Verified with Gemini and saved in this tab
                            </motion.span>
                        )}
                    </div>
                    <Button variant="outline" disabled={busy} onClick={() => {
                        sessionStorage.removeItem('gemini_api_key');
                        setApiKey(''); setError(''); setSaved(false);
                    }}>Remove key</Button>
                    <Button disabled={busy} onClick={handleSave}>
                        {busy ? 'Checking…' : 'Verify & Save'}
                    </Button>
                </div>
            </Card>
        </div>
    );
};

export default Settings;
