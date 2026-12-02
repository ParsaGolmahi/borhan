import { useState } from 'react';
import { apiRequest, setAuthToken } from './lib/api';
import { ThemeProvider } from './lib/theme';
import type { User } from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicPortal } from './components/PublicPortal';
import { StudentPanel } from './components/panels/StudentPanel';
import { TeacherPanel } from './components/panels/TeacherPanel';
import { SchoolAdminPanel } from './components/panels/SchoolAdminPanel';

function BorhanApp() {
  const [user, setUser] = useState<User | null>(null);

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear client memory regardless of server response
    }
    setAuthToken(null);
    setUser(null);
  };

  if (!user) {
    return <PublicPortal onAuthenticated={setUser} />;
  }

  if (user.role === 'teacher') {
    return <TeacherPanel user={user} onLogout={handleLogout} />;
  }

  if (user.role === 'admin') {
    return <SchoolAdminPanel user={user} onLogout={handleLogout} />;
  }

  return <StudentPanel user={user} onLogout={handleLogout} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BorhanApp />
      </ThemeProvider>
    </ErrorBoundary>
  );
}
