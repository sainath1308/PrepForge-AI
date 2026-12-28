import { useState } from 'react';
// Force Rebuild
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [statusMessage, setStatusMessage] = useState('Signing In...');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setStatusMessage('Signing In...');

    // ⏳ Show "Waking up..." message if it takes > 2 seconds
    const slowServerTimer = setTimeout(() => {
      setStatusMessage('Waking up server... please wait ⏳');
    }, 2000);

    const verySlowServerTimer = setTimeout(() => {
      setStatusMessage('Still connecting... almost there 🚀');
    }, 10000);

    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      await login(email, password);
      // Timers will be cleared when component unmounts navigation
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      if (err.code === 'ECONNABORTED' || !err.response) {
        setError('Server was sleeping and is now waking up. Please try again!');
      } else {
        setError('Invalid email or password');
      }
    } finally {
      clearTimeout(slowServerTimer);
      clearTimeout(verySlowServerTimer);
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <Card className="w-full max-w-md p-8" glass>
        <div className="text-center mb-8">
          <h1 className="text-2xl font-display font-bold mb-2">Welcome back</h1>
          <p className="text-text-secondary text-sm">
            Enter your email to access your personalized roadmap
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-sm rounded-lg text-center">
            {error}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="email">
              Email
            </label>
            <Input id="email" name="email" type="email" placeholder="name@example.com" required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="password">
              Password
            </label>
            <Input id="password" name="password" type="password" placeholder="••••••••" required />
          </div>

          <Button className="w-full mt-6" size="lg" disabled={loading}>
            {loading ? statusMessage : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-text-secondary">
          Don't have an account?{' '}
          <Link to="/signup" className="text-primary hover:text-primary-hover font-medium">
            Sign up
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default Login;
