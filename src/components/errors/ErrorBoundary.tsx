import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button.tsx';

interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  message?: string;
  retryLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught UI error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-lg border border-[#DCE3EC] bg-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B91C1C]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-[#10253F]">
              {this.props.title ?? 'Something went wrong'}
            </h2>
            <p className="mt-2 text-sm text-[#4B5B70] leading-relaxed">
              {this.props.message ??
                'An unexpected interface error occurred. You can safely retry without losing saved records.'}
            </p>
            <div className="mt-6">
              <Button onClick={this.handleReset} variant="primary" size="sm">
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {this.props.retryLabel ?? 'Try again'}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
