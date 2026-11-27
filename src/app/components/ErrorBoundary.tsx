import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    void error;
    void info;
  }

  handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            backgroundColor: '#08090B',
            color: '#F5F5F5',
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '560px',
              width: '100%',
              padding: '1.75rem',
              backgroundColor: 'rgba(255, 255, 255, 0.035)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              borderRadius: '16px',
              boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.65)',
            }}
          >
            <h1
              style={{
                margin: '0 0 0.5rem',
                fontSize: '1.25rem',
                color: '#F5F5F5',
              }}
            >
              PRIVY — Application Initialization Error
            </h1>
            <p
              style={{
                margin: '0 0 1rem',
                fontSize: '0.875rem',
                color: '#A1A1AA',
                lineHeight: 1.5,
              }}
            >
              A runtime rendering error occurred during initialization. Your raw data was
              never transmitted.
            </p>
            <pre
              style={{
                margin: '0 0 1.25rem',
                padding: '0.75rem',
                backgroundColor: '#101216',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                borderRadius: '10px',
                fontSize: '0.8rem',
                color: '#F5F5F5',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {this.state.errorMessage || 'Unknown rendering exception'}
            </pre>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                padding: '0.55rem 1.05rem',
                backgroundColor: '#F5F5F5',
                color: '#08090B',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
