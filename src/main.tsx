import './fixedRaf';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './rotateHint';
import './landscapeFit';

createRoot(document.getElementById('root')!).render(<App />);
