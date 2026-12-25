import React from 'react';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.includes('Missing or insufficient permissions')) {
        friendly =
          'Cloud sync permission check failed. Please sign in with a verified Google account or continue editing locally.';
      }
      return (
        <div className="min-h-screen desk-striped-wall flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#fffaf7] retro-window-frame rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-gradient-to-r from-[#f7c6d9] to-[#dcd8f9] border-b border-[#4a3746] flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-[#3b2937]">
                keepsake_notice.exe
              </span>
            </div>
            <div className="p-6 space-y-4">
              <h1 className="font-serif text-2xl font-semibold text-[#2c2129]">
                Something interrupted the memory stick
              </h1>
              <p className="text-sm text-[#5c4957] leading-relaxed break-words">{friendly}</p>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.reload();
                }}
                className="retro-button px-4 py-2 rounded-md bg-[#f5c2d7] hover:bg-[#f0b1cb] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer"
              >
                Reload Keepsake
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
