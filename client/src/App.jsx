import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./hooks/useAuth";
import AuthScreen from "./components/AuthScreen";
import Dashboard from "./components/Dashboard";
import "./App.css";

function AppContent() {
  const { user, booting } = useAuth();

  if (booting) {
    return (
      <main className="boot-screen">
        <div className="spinner" aria-label="Loading"></div>
      </main>
    );
  }

  return user ? <Dashboard /> : <AuthScreen />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
