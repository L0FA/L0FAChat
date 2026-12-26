import { useChat } from "./hooks/useChat";
import Login from "./components/Login";
import Chat from "./components/Chat";
import ThemeBackground from "./components/ThemeBackground";
import SplashScreen from "./components/SplashScreen";

export default function App() {
    const { user } = useChat();

    return (
        <div className="w-full flex flex-col" style={{ height: "100dvh" }}>
            <SplashScreen />
            <ThemeBackground />
            {!user ? <Login /> : <Chat />}
        </div>
    );
}