import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { applyEarlyPrefs } from './lib/prefs.jsx';

applyEarlyPrefs();

// Hide the floating tab bar while the on-screen keyboard is open (iOS moves fixed bars above it)
const isTextField = (el) => el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' ||
  (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'file', 'range'].includes(el.type)));
document.addEventListener('focusin', (e) => { if (isTextField(e.target)) document.documentElement.classList.add('kb-open'); });
document.addEventListener('focusout', () => setTimeout(() => {
  if (!isTextField(document.activeElement)) document.documentElement.classList.remove('kb-open');
}, 50));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
