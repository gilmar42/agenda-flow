'use client';

import { useMemo, useSyncExternalStore } from 'react';

export interface UserProfile {
  name: string;
  email: string;
  workspaceName: string;
}

export function useAuth() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const user = useMemo<UserProfile | null>(() => {
    if (!mounted) return null;

    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch (e) {
        console.error('Erro ao ler dados da sessão:', e);
      }
    }

    return null;
  }, [mounted]);

  // Retornamos os dados apenas quando o componente estiver montado no navegador
  // Isso evita o erro de "cascading renders" e conflitos de hidratação
  return {
    user,
    mounted,
    userName: user?.name || 'Profissional',
    workspaceName: user?.workspaceName || 'Agenda Flow'
  };
}
