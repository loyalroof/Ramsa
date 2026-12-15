import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Ramsa UI boundary caught an error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-6 text-center text-[#1C1917] dark:bg-[#0F1419] dark:text-[#F4F1EA]">
          <div className="w-full max-w-md rounded-2xl border border-[#E7E5E4] bg-white p-8 shadow-sm dark:border-[#24303C] dark:bg-[#171F26]">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A3412] dark:text-[#E29578]">
              Ramsa · رمسة
            </p>
            <h1 className="mt-3 font-serif text-2xl font-bold">
              Something interrupted the story
            </h1>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#A8B3BE]">
              حدث خلل غير متوقع في الصفحة. يمكنك إعادة التحميل للمتابعة.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#9A3412] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7C2D12]"
            >
              Reload · إعادة التحميل
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
      console.warn('Ramsa Service Worker registration skipped:', err);
    });
  });
}
