import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado ao carregar o aplicativo.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('NavalhaCaixa ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-dark-surface text-dark-on-surface flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-dark-surface-container-low border border-dark-outline-variant rounded-md p-6 flex flex-col items-center text-center gap-4">
            <span className="w-12 h-12 rounded-full bg-dark-error-container text-dark-error flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-md text-dark-on-surface">
                Algo deu errado
              </h1>
              <p className="font-body text-body-md text-dark-on-surface-variant break-words">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] px-4 rounded bg-dark-primary text-dark-on-primary font-label text-label-lg inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
