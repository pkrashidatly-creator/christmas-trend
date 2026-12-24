
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";

import ScratchCard from "./ScratchCard";
import "./SecretSanta.css";

export default function SecretSanta() {
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);

      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      navigate("/", { replace: true });

    } catch (error) {
      console.error("Logout error:", error.message);

      alert("Unable to logout. Please try again.");

      setLoggingOut(false);
    }
  };

  return (
    <main className="secret-santa-page">

      <header className="secret-santa-navbar">

        <div className="secret-santa-logo">
          CHRISTMAS <span>TREND</span>
        </div>

        <button
          className="secret-santa-logout"
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "LOGGING OUT..." : "LOGOUT"}
        </button>

      </header>

      <section className="secret-santa-content">

        <div className="secret-santa-decoration">
          ✦ ❄ ✦
        </div>

        <p className="secret-santa-eyebrow">
          THE MAGIC OF GIVING
        </p>

        <h1>
          Your Christmas
          <br />
          <span>Surprise Awaits.</span>
        </h1>

        <p className="secret-santa-description">
          A little mystery, a special friend,
          and one beautiful Christmas memory.
        </p>

        <div className="secret-santa-greeting">
          Welcome to your Secret Santa celebration!
        </div>

        <ScratchCard />

      </section>

      <footer className="secret-santa-footer">
        MADE WITH LOVE <span>♥</span> THIS CHRISTMAS
      </footer>

    </main>
  );
}
