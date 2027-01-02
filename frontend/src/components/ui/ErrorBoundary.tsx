import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Portal runtime error:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md surface-card rounded-xl p-7 text-center space-y-4">
          <BrandLogo variant="header" className="justify-center" />
          <div className="mx-auto w-12 h-12 rounded-full bg-kumkum-soft text-kumkum flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-xl font-bold text-ink">
            Something went wrong
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            This page ran into an unexpected error. Please reload to continue safely.
          </p>
          {this.state.message && (
            <p className="text-xs font-mono text-ink-subtle bg-warm-band rounded px-3 py-2 break-words">
              {this.state.message}
            </p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 rounded-lg btn-primary px-5 py-2.5 text-sm font-heading font-bold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Reload page</span>
          </button>
        </div>
      </div>
    );
  }
}
