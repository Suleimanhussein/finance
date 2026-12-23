import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, PieChart, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../services/api";

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ email, password });
      showToast("Signed in successfully");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid email or password"));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError("");
  };

  return (
    <div className="flex min-h-screen bg-ivorybg text-oliveink">
      {/* Left Brand Panel (Light #f3ff74 + #283113) */}
      <div className="hidden w-1/2 flex-col justify-between border-r border-oliveborder bg-limeglow p-12 text-oliveink lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-oliveink text-limeglow shadow-sm">
            <Wallet className="h-6 w-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">FinPulse</span>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-oliveink">
            Take complete control of your personal finances.
          </h1>
          <p className="text-base leading-relaxed text-oliveink/80">
            Track dollar income and expenses in real time, monitor monthly category
            budgets, and uncover spending insights with interactive analytics.
          </p>

          <div className="space-y-3.5 pt-2">
            <div className="flex items-center gap-3.5 rounded-2xl border border-oliveink/10 bg-white/80 px-4 py-3 text-sm font-medium text-oliveink">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-oliveink text-limeglow">
                <TrendingUp className="h-4 w-4" />
              </div>
              <span>6-month cashflow trends &amp; monthly savings insights</span>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl border border-oliveink/10 bg-white/80 px-4 py-3 text-sm font-medium text-oliveink">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-oliveink text-limeglow">
                <PieChart className="h-4 w-4" />
              </div>
              <span>Category budgets with instant threshold alerts</span>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl border border-oliveink/10 bg-white/80 px-4 py-3 text-sm font-medium text-oliveink">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-oliveink text-limeglow">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <span>Private encrypted accounts &amp; CSV statements</span>
            </div>
          </div>
        </div>

        <p className="text-xs font-medium text-oliveink/60">
          FinPulse • Personal Finance Tracker
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl border border-oliveborder bg-white p-8 shadow-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-oliveink/15 bg-limeglow text-oliveink">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-oliveink">FinPulse</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-oliveink">
            Sign in to your account
          </h2>
          <p className="mt-1.5 text-sm text-oliveink/65">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-oliveink underline decoration-limeglow decoration-2 underline-offset-4 hover:opacity-80"
            >
              Create one for free
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-oliveink">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-oliveink/45" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-oliveborder bg-white py-2.5 pl-10 pr-4 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-oliveink">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-oliveink/45" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-oliveborder bg-white py-2.5 pl-10 pr-11 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-oliveink/50 hover:text-oliveink"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-oliveink py-2.5 text-sm font-semibold text-limeglow shadow-sm transition hover:bg-oliveink/90 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-oliveborder bg-ivorybg p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-oliveink/60">
              Quick Demo Access
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemo("demo@finance.local", "Demo1234!")}
                className="rounded-lg border border-oliveborder bg-white px-3 py-1.5 text-xs font-semibold text-oliveink hover:bg-limeglow"
              >
                Personal Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin@finance.local", "Admin1234!")}
                className="rounded-lg border border-oliveborder bg-white px-3 py-1.5 text-xs font-semibold text-oliveink hover:bg-limeglow"
              >
                Admin Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
