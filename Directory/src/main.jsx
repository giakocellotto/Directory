import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { applyEarlyPrefs } from './lib/prefs.jsx';

applyEarlyPrefs();

// The floating bar is on every page. It steps aside only while the on-screen keyboard is really open
// (iOS would lift it above the keys): a field with the cursor alone is not enough.
const isTextField = (el) => el && (el.tagName === 'TEXTAREA' ||
  (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'file', 'range'].includes(el.type)));
const view = window.visualViewport;
// (the search field of the bar is the exception: there the bar rides on top of the keyboard, see Dock.jsx)
const checkKeyboard = () => {
  const covered = view ? document.documentElement.clientHeight - view.height * view.scale : 0;
  document.documentElement.classList.toggle('kb-open', isTextField(document.activeElement) && !document.activeElement.closest('.dock') && covered > 150);
};
view?.addEventListener('resize', checkKeyboard);
document.addEventListener('focusin', checkKeyboard);
document.addEventListener('focusout', () => setTimeout(checkKeyboard, 50));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
