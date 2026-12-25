import { RouterProvider } from 'react-router-dom';

import { useDocumentInPlace } from '../platform/viewport/useDocumentInPlace';

import { AppErrorBoundary } from './ErrorBoundary';
import { OrientationGate } from './OrientationGate';
import { AppProviders } from './providers/AppProviders';
import { router } from './router';

export function App() {
  useDocumentInPlace();
  return (
    <AppProviders>
      <OrientationGate />
      <AppErrorBoundary>
        <RouterProvider router={router} />
      </AppErrorBoundary>
    </AppProviders>
  );
}
