import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import 'katex/dist/katex.min.css';
import { SettingsProvider } from './context/SettingsContext';
import { StateProvider } from './context/StateContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <StateProvider>
        <App />
      </StateProvider>
    </SettingsProvider>
  </StrictMode>,
);
