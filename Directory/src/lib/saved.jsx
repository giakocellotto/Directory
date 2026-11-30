import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { useUi } from './ui.jsx';
import { fetchSavedIds, toggleSave } from './data.js';

const SavedCtx = createContext(null);

export function SavedProvider({ children }) {
  const { user, ready } = useAuth();
  const { toast } = useUi();
  const navigate = useNavigate();
  const [ids, setIds] = useState(new Set());
  const [connectFor, setConnectFor] = useState(null); // foundry object for the "Connect" modal

  useEffect(() => { fetchSavedIds(user?.id).then(setIds).catch(() => setIds(new Set())); }, [user?.id]);

  const requireLogin = useCallback(() => {
    if (user) return false;
    if (!ready) return true; // session still loading: ignore the tap instead of bouncing to login
    toast('Log in to save foundries and create folders');
    navigate('/login', { state: { from: location.pathname } });
    return true;
  }, [user, ready, navigate, toast]);

  const toggle = useCallback(async (foundry) => {
    if (requireLogin()) return;
    const was = ids.has(foundry.id);
    setIds((s) => { const n = new Set(s); was ? n.delete(foundry.id) : n.add(foundry.id); return n; });
    try {
      await toggleSave(user.id, foundry.id, was);
      toast(was ? `Removed ${foundry.name} from Saved` : `Saved ${foundry.name}`);
    } catch (e) {
      setIds((s) => { const n = new Set(s); was ? n.add(foundry.id) : n.delete(foundry.id); return n; });
      toast(e.message || 'Could not save');
    }
  }, [ids, user, toast, requireLogin]);

  const connect = useCallback((foundry) => { if (!requireLogin()) setConnectFor(foundry); }, [requireLogin]);

  return (
    <SavedCtx.Provider value={{ ids, isSaved: (id) => ids.has(id), toggle, connect, connectFor, closeConnect: () => setConnectFor(null), requireLogin }}>
      {children}
    </SavedCtx.Provider>
  );
}
export const useSaved = () => useContext(SavedCtx);
