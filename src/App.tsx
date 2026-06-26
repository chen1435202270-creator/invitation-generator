import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import GlassFilter from '@/components/common/GlassFilter';
import { Toaster } from '@/components/ui/sonner';
import { InvitationProvider } from '@/contexts/InvitationContext';
import { ThemeProvider } from '@/contexts/ThemeContext';

import { routes } from './routes';

export default function App() {
  return (
    <ThemeProvider>
      <InvitationProvider>
        <Router>
          <ErrorBoundary>
            <GlassFilter />
            <IntersectObserver />
            <div className="flex flex-col min-h-screen notranslate" translate="no">
              <main className="flex-grow">
                <Routes>
                  {routes.map((route, index) => (
                    <Route
                      key={index}
                      path={route.path}
                      element={route.element}
                    />
                  ))}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
            <Toaster />
          </ErrorBoundary>
        </Router>
      </InvitationProvider>
    </ThemeProvider>
  );
}
