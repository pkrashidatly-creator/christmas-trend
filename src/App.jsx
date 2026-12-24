
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { supabase } from "./supabase";
import GoogleLogin from "./components/GoogleLogin";
import SecretSanta from "./components/SecretSanta";

import "./App.css";

function HomePage() {
  return (
    <main className="christmas-home" id="home">
      <div className="snowfall" aria-hidden="true">
        {Array.from({ length: 25 }).map((_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${(i % 8) * 0.7}s`,
              animationDuration: `${7 + (i % 6)}s`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      <div className="christmas-frame">
        <div className="home-decorations" aria-hidden="true">
  <span className="decoration-gift">
    <img
              src="/Festive Gold Gift Box with Holly Bow.png"
              alt="gift"
            />
    
  </span>
  <span className="decoration-santa-top">
    <img
              src="/mycap.png"
              alt="Cap"
            />
  </span>
  <span className="decoration-santa-bottom"><img
              src="/Jolly Santa with Snowflake Sack.png"
              alt="Christmas house with Santa and gifts"
            />

            </span>
</div>
        <header className="christmas-header">
          <div className="christmas-logo">
            CHRISTMAS <span>TREND</span>
          </div>

          <nav className="christmas-nav">
            <a href="#home" className="active">Home</a>
            <span>SECRET SANTA 2026</span>
          </nav>
        </header>

        <section className="christmas-hero">
          <div className="christmas-content">
            <p className="christmas-eyebrow">
              ✦ A LITTLE CHRISTMAS MAGIC ✦
            </p>

            <h1>
              Santa is ready
              <br />
              with a surprise
              <br />
              for <span>you!</span>
            </h1>

            <p className="christmas-description">
              A little mystery, a little surprise,
              and one special Christmas friend
              waiting just for you.
            </p>

            <GoogleLogin />

            <p className="christmas-note">
              ✨ Sign in to discover your Christmas friend.
            </p>
          </div>

          <div className="christmas-illustration">
            <img
              src="/christmas-house.png.png"
              alt="Christmas house with Santa and gifts"
            />
          </div>
        </section>

        <footer className="christmas-footer">
          MADE WITH <span>♥</span> THIS CHRISTMAS
        </footer>
      </div>
    </main>
  );
}

function AppContent() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.error("Session error:", error);
      }

      if (active) {
        setUser(data.session?.user ?? null);
        setLoading(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("Auth event:", event);

      if (active) {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <main className="loading-screen">
        <div className="loader" />
        <p>Preparing Christmas Magic...</p>
      </main>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? <Navigate to="/secret-santa" replace /> : <HomePage />
        }
      />

      <Route
        path="/secret-santa"
        element={
          user ? <SecretSanta /> : <Navigate to="/" replace />
        }
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
