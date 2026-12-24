
import { useState } from "react";
import "./App.css";
import Swal from "sweetalert2";
import { supabase } from "./supabase";
import ScratchCard from "./ScratchCard";

const people = [
  "Rashida",
  "Mithun Balan",
  "Arun",
  "Mridula",
  "Safwan",
  "Shahfas",
  "Subin",
  "Hadil",
  "Adhil",
  "Rajesh",
  "Muhsin",
  "Murshid",
  "Noufal",
  "Asfar",
  "Nivin",
  "Hari",
  "Rayees",
  "Arshad",
  "Shameen",
  "Neelkishan",
  "Samvedh",
  "Shamil",
  "Vaishnav",
];

function App() {
  const isAdmin =
    new URLSearchParams(window.location.search).get("admin") === "1";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessToken, setAccessToken] = useState("");

  const [participants, setParticipants] = useState([]);
  const [settings, setSettings] = useState(null);

  const [loading, setLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [showScratch, setShowScratch] = useState(false);
  const [recipient, setRecipient] = useState("");

  const snowflakes = Array.from({ length: 35 }, (_, i) => ({
    id: i,
    left: `${(i * 37) % 100}%`,
    delay: `${(i % 10) * -1.5}s`,
    duration: `${7 + (i % 6)}s`,
    size: `${3 + (i % 5)}px`,
  }));

  function showError(title, error, fallback) {
    Swal.fire({
      title,
      text: error?.message || fallback,
      icon: "error",
      confirmButtonColor: "#c91f2b",
      background: "#fffaf5",
      color: "#7c1b22",
    });
  }

  // Email + Name registration
  async function joinParticipant() {
    if (!name) {
      Swal.fire("Select your name", "Please select your name.", "warning");
      return;
    }

    if (!email.trim()) {
      Swal.fire("Email required", "Please enter your email address.", "warning");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "join-secret-santa",
        {
          body: {
            name,
            email: email.trim().toLowerCase(),
          },
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || "Registration failed");
      }

      if (!data?.access_token) {
        throw new Error("Access token missing. Please update the Join Function.");
      }

      setAccessToken(data.access_token);
      setName(data.name);
      setRegistered(true);

      Swal.fire({
        title: "You're In! 🎄",
        text: "Your Secret Santa registration is complete.",
        icon: "success",
        confirmButtonColor: "#c91f2b",
      });
    } catch (error) {
      console.error("Join error:", error);
      showError("Registration Error", error, "Unable to register.");
    } finally {
      setLoading(false);
    }
  }

  // Admin dashboard data
  async function loadAdminData() {
    if (!password.trim()) {
      Swal.fire("Password required", "Enter admin password.", "warning");
      return;
    }

    setAdminLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-get-participants",
        {
          body: { password },
        }
      );

      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.error || "Unable to load participants");
      }

      setParticipants(data.participants || []);
      setSettings(data.settings);
    } catch (error) {
      console.error("Admin error:", error);
      showError("Login Error", error, "Unable to load participants.");
    } finally {
      setAdminLoading(false);
    }
  }

  // Draw
  async function performDraw() {
    const joinedCount = participants.filter((p) => p.joined).length;

    const allJoined =
      participants.length >= 2 &&
      joinedCount === participants.length;

    if (!allJoined) {
      Swal.fire(
        "Not ready yet",
        "Everyone must register before the draw.",
        "warning"
      );
      return;
    }

    const confirmation = await Swal.fire({
      title: "Start Secret Santa Draw?",
      text: "The draw can only happen once. This cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, start draw",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#c91f2b",
    });

    if (!confirmation.isConfirmed) return;

    setAdminLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "admin-secret-santa-draw",
        {
          body: { password },
        }
      );

      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.error || "Draw failed");
      }

      await Swal.fire({
        title: "Draw Completed! 🎉",
        text: "Secret Santa assignments are ready.",
        icon: "success",
        confirmButtonColor: "#c91f2b",
      });

      await loadAdminData();
    } catch (error) {
      console.error("Draw error:", error);
      showError("Draw Failed", error, "Please try again.");
    } finally {
      setAdminLoading(false);
    }
  }

  // Get own assignment
  async function revealRecipient() {
    try {
      const { data, error } = await supabase.functions.invoke(
        "get-my-secret-santa",
        {
          body: { token: accessToken },
        }
      );

      if (error) throw error;

      if (!data?.success || !data?.recipient) {
        throw new Error(
          data?.error || "Your Secret Santa is not available yet."
        );
      }

      setRecipient(data.recipient);
      setShowScratch(true);
    } catch (error) {
      console.error("Reveal error:", error);
      showError(
        "Not Available Yet",
        error,
        "The draw has not been completed."
      );
    }
  }

  if (showScratch) {
    return (
      <ScratchCard
        recipient={recipient}
        onBack={() => {
          setShowScratch(false);
          setRecipient("");
        }}
      />
    );
  }

  // ADMIN PAGE
  if (isAdmin) {
    const joinedCount = participants.filter((p) => p.joined).length;
    const pendingCount = participants.length - joinedCount;

    const allJoined =
      participants.length >= 2 &&
      joinedCount === participants.length;

    return (
      <div className="app-container">
        <div className="secret-card admin-card">
          <h1>🎅 Secret Santa</h1>
          <p className="subtitle">Admin Dashboard · Christmas 2026</p>

          {!settings ? (
            <div className="admin-login">
              <input
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") loadAdminData();
                }}
              />

              <button onClick={loadAdminData} disabled={adminLoading}>
                {adminLoading ? "Please wait..." : "Login"}
              </button>
            </div>
          ) : (
            <>
              <div className="admin-stats">
                <div>
                  <strong>{joinedCount}</strong>
                  <span>Joined</span>
                </div>
                <div>
                  <strong>{pendingCount}</strong>
                  <span>Pending</span>
                </div>
                <div>
                  <strong>{participants.length}</strong>
                  <span>Total</span>
                </div>
              </div>

              <h2>Participants</h2>

              <div className="participant-list">
                {participants.map((person) => (
                  <div className="participant-row" key={person.name}>
                    <div>
                      <strong>{person.name}</strong>
                      <span className="participant-email">
                        {person.email || "Email not registered"}
                      </span>
                      <span className={person.joined ? "joined" : "pending"}>
                        {person.joined ? "✓ Joined" : "Not joined"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {settings.draw_completed ? (
                <div className="draw-status">
                  🎉 Secret Santa Draw Completed!
                </div>
              ) : (
                <button
                  className="draw-button"
                  onClick={performDraw}
                  disabled={!allJoined || adminLoading}
                >
                  {adminLoading
                    ? "Please wait..."
                    : allJoined
                    ? "🎁 Start Secret Santa Draw"
                    : `Waiting for ${pendingCount} participants`}
                </button>
              )}

              <button
                className="refresh-button"
                onClick={loadAdminData}
                disabled={adminLoading}
              >
                Refresh Participants
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // PARTICIPANT PAGE
  return (
    <main className="christmas-page">
      <div className="snow-container">
        {snowflakes.map((snow) => (
          <span
            key={snow.id}
            className="snowflake"
            style={{
              left: snow.left,
              animationDelay: snow.delay,
              animationDuration: snow.duration,
              width: snow.size,
              height: snow.size,
            }}
          />
        ))}
      </div>

      <header className="site-header">
        <div className="logo">
          My Santa<span>.</span>
        </div>
        <div className="header-year">CHRISTMAS 2026</div>
      </header>

      <section className="hero-section">
        <div className="hero-content">
          <p className="eyebrow">✦ A LITTLE CHRISTMAS MAGIC ✦</p>

          <h1>
            Secret
            <br />
            <span>Santa</span>
          </h1>

          {!registered ? (
            <>
              <p className="hero-description">
                Enter your details to join the Christmas Secret Santa!
              </p>

              <div className="entry-form">
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                <select
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                >
                  <option value="">Select your name</option>
                  {people.map((person) => (
                    <option key={person} value={person}>
                      {person}
                    </option>
                  ))}
                </select>

                <button
                  className="reveal-button"
                  onClick={joinParticipant}
                  disabled={loading}
                >
                  {loading ? "Joining..." : "Join Secret Santa"}
                  <span> →</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="hero-description">
                Welcome, {name}! Your Secret Santa registration is complete.
              </p>

              <p className="eyebrow">✓ YOU ARE REGISTERED</p>

              <button
                className="reveal-button"
                onClick={revealRecipient}
              >
                Reveal Your Santa
                <span> →</span>
              </button>

              <p className="secret-note">
                Keep the magic alive. Keep it a secret! 🤫
              </p>
            </>
          )}
        </div>

        <div className="santa-visual">
          <div className="santa-glow"></div>
          <img
            src="/santas.webp"
            alt="Santa Claus"
            className="santa-image"
          />
          <div className="floating-star star-one">✦</div>
          <div className="floating-star star-two">✧</div>
          <div className="floating-star star-three">✦</div>
        </div>

        <div className="hero-bottom-text">
          MADE WITH CHRISTMAS MAGIC
        </div>
      </section>
    </main>
  );
}

export default App;
