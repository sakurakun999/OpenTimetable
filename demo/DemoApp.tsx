import { useEffect, useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ViewScreen } from '../src/components/ViewScreen';
import { AdminScreen } from '../src/components/AdminScreen';
import { NotFoundScreen } from '../src/components/NotFoundScreen';
import { ToastProvider } from '../src/components/ui/Toast';
import { ErrorBoundary } from '../src/components/ui/ErrorBoundary';
import { DemoBar } from './DemoBar';
import { DemoGuide } from './DemoGuide';
import {
  type DemoTimePreset,
  getDemoTimePreset,
  setDemoTimePreset,
  subscribeDemoStore,
} from './demoStore';

function DemoLayout() {
  const location = useLocation();
  const [timePreset, setTimePreset] = useState<DemoTimePreset>(() => getDemoTimePreset());

  useEffect(() => {
    return subscribeDemoStore(() => {
      setTimePreset(getDemoTimePreset());
    });
  }, []);

  const isViewScreen = location.pathname === '/';

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-background text-foreground">
      <DemoBar timePreset={timePreset} onChangeTimePreset={setDemoTimePreset} />
      <div
        className={`demo-viewport flex-1 min-h-0 ${
          isViewScreen ? 'overflow-hidden' : 'overflow-y-auto'
        }`}
      >
        <Routes>
          <Route path="/" element={<ViewScreen />} />
          <Route path="/admin" element={<AdminScreen />} />
          <Route path="/guide" element={<DemoGuide />} />
          <Route path="*" element={<NotFoundScreen />} />
        </Routes>
      </div>
    </div>
  );
}

export function DemoApp() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <HashRouter>
          <DemoLayout />
        </HashRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default DemoApp;
