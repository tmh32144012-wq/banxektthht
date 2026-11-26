import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getAccessToken, setAccessToken } from '../api/client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [compareIds, setCompareIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('autolux_compare') || '[]');
      return Array.isArray(saved) ? saved.slice(0, 4) : [2, 8];
    } catch {
      return [2, 8];
    }
  });
  const [toast, setToast] = useState(null);
  const [leadModalCar, setLeadModalCar] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3600);
  };

  useEffect(() => {
    localStorage.setItem('autolux_compare', JSON.stringify(compareIds));
  }, [compareIds]);

  useEffect(() => {
    async function restoreSession() {
      if (!getAccessToken()) {
        setAuthLoading(false);
        return;
      }
      try {
        const res = await apiFetch('/auth/me');
        setUser(res.user);
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    }
    restoreSession();
  }, []);

  const login = async (identifier, password) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
    setAccessToken(res.accessToken);
    setUser(res.user);
    showToast(`Chào mừng ${res.user.name} (${res.user.role}).`);
    return res.user;
  };

  const register = async (payload) => {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setAccessToken(res.accessToken);
    setUser(res.user);
    showToast('Đăng ký tài khoản AutoLux thành công.');
    return res.user;
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAccessToken(null);
    setUser(null);
    showToast('Đã đăng xuất khỏi hệ thống.');
  };

  const toggleCompare = (variantId, name) => {
    const id = Number(variantId);
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        showToast(`Đã bỏ ${name || 'xe'} khỏi danh sách so sánh.`);
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 4) {
        showToast('Chỉ so sánh tối đa 4 phiên bản cùng lúc.');
        return prev;
      }
      showToast(`Đã thêm ${name || 'xe'} vào bảng so sánh (${prev.length + 1}/4).`);
      return [...prev, id];
    });
  };

  const toggleFavorite = async (variantId) => {
    if (!user || user.role !== 'Customer') {
      showToast('Vui lòng đăng nhập tài khoản Khách hàng để lưu xe yêu thích.');
      return;
    }
    try {
      const res = await apiFetch(`/auth/favorites/${variantId}`, { method: 'POST' });
      setUser((prev) => ({ ...prev, favorites: res.favorites }));
      showToast('Đã cập nhật danh sách xe yêu thích.');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        logout,
        compareIds,
        setCompareIds,
        toggleCompare,
        toggleFavorite,
        toast,
        showToast,
        leadModalCar,
        setLeadModalCar
      }}
    >
      {children}
      {toast && <div className="toast" role="status">{toast}</div>}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
