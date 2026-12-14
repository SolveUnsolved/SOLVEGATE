import React from 'react';
import type { AppProps } from 'next/app';
import '@/styles/globals.css';
import { AppStateProvider } from '@/components/layout/Shell';
import { ToastProvider } from '@/components/ui/Toast';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <AppStateProvider>
      <ToastProvider>
        <Component {...pageProps} />
      </ToastProvider>
    </AppStateProvider>
  );
}
