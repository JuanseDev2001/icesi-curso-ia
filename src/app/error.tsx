/**
 * @file Error Page
 * @description Error boundary handler for the home page
 */

'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log the error to console for debugging
    console.error('Page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-white dark:bg-black flex items-center justify-center">
      <div className="container mx-auto px-4 py-8 text-center">
        {/* Error Icon */}
        <div className="text-6xl mb-6">⚠️</div>

        {/* Error Title */}
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
          Algo salió mal
        </h1>

        {/* Error Description */}
        <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-6">
          Lo sentimos, ocurrió un error inesperado al cargar la página. Por favor, intenta de nuevo.
        </p>

        {/* Error Details (Dev only) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6 text-left max-w-lg mx-auto">
            <p className="text-sm font-mono text-red-700 dark:text-red-300 break-words">
              {error.message || 'Unknown error'}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={reset} size="lg">
            Intentar de nuevo
          </Button>
          <Button variant="outline" size="lg" onClick={() => window.location.href = '/'}>
            Volver al inicio
          </Button>
        </div>
      </div>
    </div>
  );
}
