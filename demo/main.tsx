import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './demo.css';
import { DemoApp } from './DemoApp';

document.title = 'OpenTimetable Demo | 授業時間割';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoApp />
  </StrictMode>,
);
