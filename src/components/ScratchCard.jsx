
import { useEffect, useRef, useState } from "react";
import { supabase } from "../supabase";
import "./ScratchCard.css";

export default function ScratchCard() {
  const canvasRef = useRef(null);
  const isDrawing = useRef(false);
  const scratchCount = useRef(0);
  const requestInProgress = useRef(false);
  const mounted = useRef(true);

  const [friend, setFriend] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPopup, setShowPopup] = useState(false);

  const [registered, setRegistered] = useState(false);
  const [names, setNames] = useState([]);
  const [nameInput, setNameInput] = useState("");
  const [registering, setRegistering] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  // Normalize Supabase response
  const getResult = (data) => {
    return Array.isArray(data) ? data[0] : data;
  };

  // 1. Initialize participant
  useEffect(() => {
    let active = true;
    mounted.current = true;

    const initialize = async () => {
      try {
        setLoading(true);
        setError("");

        // Verify login session
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!sessionData?.session?.user) {
          throw new Error("Please sign in to continue.");
        }

        // Check participant registration
        const { data: statusData, error: statusError } =
          await supabase.rpc("get_my_participant_status");

        if (statusError) {
          console.error("Participant status:", statusError);
          throw statusError;
        }

        if (!active) return;

        const status = getResult(statusData);

        if (status?.is_registered) {
          setRegistered(true);

          // Previously revealed assignment
          if (status.already_scratched) {
            const {
              data: friendData,
              error: friendError,
            } = await supabase.rpc("reveal_my_friend");

            if (friendError) throw friendError;

            if (!active) return;

            const result = getResult(friendData);

            if (result?.friend_name) {
              setFriend(result.friend_name);
              setIsRevealed(true);
            } else {
              setError("Your assigned friend could not be loaded.");
            }
          }
        } else {
          // Load available participant names
          const {
            data: availableNames,
            error: namesError,
          } = await supabase.rpc(
            "get_available_participant_names"
          );

          if (namesError) throw namesError;

          if (!active) return;

          const normalizedNames = (availableNames || [])
            .map((item) => {
              if (typeof item === "string") {
                return { name: item };
              }

              return { name: item?.name };
            })
            .filter(
              (item) =>
                typeof item.name === "string" &&
                item.name.trim() !== ""
            );

          setNames(normalizedNames);
        }
      } catch (err) {
        console.error("Initialization error:", err);

        if (active) {
          setError(
            err.message || "Something went wrong. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    initialize();

    return () => {
      active = false;
      mounted.current = false;
    };
  }, []);

  // 2. Draw scratch card
  useEffect(() => {
    if (!registered || loading || isRevealed) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 600;
    canvas.height = 300;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#b99a5b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#fff4d6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 30px Georgia";
    ctx.fillText("SCRATCH TO REVEAL", 300, 140);

    ctx.font = "20px Georgia";
    ctx.fillText("✦ MERRY CHRISTMAS ✦", 300, 185);

    scratchCount.current = 0;
  }, [registered, loading, isRevealed]);

  // 3. Register participant
  const handleRegister = async () => {
    if (registering || requestInProgress.current) return;

    setError("");

    const enteredName = nameInput.trim().toLowerCase();

    const matchedName = names.find(
      (item) => item.name.trim().toLowerCase() === enteredName
    );

    if (!matchedName) {
      setError(
        names.length === 0
          ? "No participant names available. Please contact the administrator."
          : "Please enter your correct registered name."
      );
      return;
    }

    try {
      setRegistering(true);
      requestInProgress.current = true;

      const { data, error: registerError } = await supabase.rpc(
        "register_participant",
        {
          p_name: matchedName.name,
        }
      );

      if (registerError) throw registerError;

      const result = getResult(data);

      if (result?.success === false) {
        throw new Error(
          result.message || "Participant registration failed."
        );
      }

      if (!mounted.current) return;

      setRegistered(true);
      setNameInput("");
      setError("");
    } catch (err) {
      console.error("Registration error:", err);

      if (mounted.current) {
        setError(
          err.message || "Unable to register. Please try again."
        );
      }
    } finally {
      requestInProgress.current = false;

      if (mounted.current) {
        setRegistering(false);
      }
    }
  };

  // 4. Reveal assigned friend
  const revealFriend = async () => {
    if (
      isRevealed ||
      requestInProgress.current ||
      !registered
    ) {
      return;
    }

    requestInProgress.current = true;
    setError("");

    try {
      const { data, error: revealError } = await supabase.rpc(
        "reveal_my_friend"
      );

      if (revealError) throw revealError;

      const result = getResult(data);

      if (!result?.friend_name) {
        throw new Error(
          "Your assigned friend is not available yet."
        );
      }

      if (!mounted.current) return;

      setFriend(result.friend_name);
      setIsRevealed(true);
      setShowPopup(true);
    } catch (err) {
      console.error("Reveal error:", err);

      if (mounted.current) {
        setError(
          err.message || "Unable to reveal your friend."
        );
      }
    } finally {
      requestInProgress.current = false;
    }
  };

  // 5. Scratch movement
  const scratch = (event) => {
    if (
      !isDrawing.current ||
      isRevealed ||
      loading ||
      requestInProgress.current
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const x =
      ((event.clientX - rect.left) / rect.width) *
      canvas.width;

    const y =
      ((event.clientY - rect.top) / rect.height) *
      canvas.height;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 27, 0, Math.PI * 2);
    ctx.fill();

    scratchCount.current += 1;

    if (scratchCount.current >= 35) {
      isDrawing.current = false;
      revealFriend();
    }
  };

  const startScratch = (event) => {
    if (
      loading ||
      isRevealed ||
      requestInProgress.current
    ) {
      return;
    }

    isDrawing.current = true;

    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    scratch(event);
  };

  const stopScratch = () => {
    isDrawing.current = false;
  };

  // 6. Loading
  if (loading) {
    return (
      <section className="scratch-section">
        <p className="scratch-description">
          Preparing your Christmas surprise...
        </p>
      </section>
    );
  }

  // 7. Main UI
  return (
    <section className="scratch-section">
      <div className="scratch-card">

        {!registered ? (
          <div className="participant-registration">
            <h3>Join the Christmas Surprise</h3>

            <p>Select your name to continue.</p>

           <input
  type="text"
  placeholder="Type your registered name"
  value={nameInput}
  onChange={(event) => {
    setNameInput(event.target.value);
    setError("");
  }}
  disabled={registering}
  autoComplete="off"
/>

            <datalist id="participant-names">
              {names.map((person) => (
                <option
                  key={person.name}
                  value={person.name}
                />
              ))}
            </datalist>

            <button
              type="button"
              onClick={handleRegister}
              disabled={registering || !nameInput.trim()}
            >
              {registering ? "Please wait..." : "Continue"}
            </button>
          </div>
        ) : (
          <>
            <div className="scratch-decoration">
              ✦ ❄ ✦
            </div>

            <div className="scratch-gift">🎁</div>

            <p className="scratch-label">
              A LITTLE CHRISTMAS MAGIC
            </p>

            <h2>Your Secret Santa</h2>

            <p className="scratch-description">
              Scratch the golden card and discover your special friend.
            </p>

            <div className="scratch-area">
              <div className="scratch-hidden">
                {friend ? (
                  <>
                    <span>🎄</span>
                    <strong>{friend}</strong>
                    <small>Your Christmas Friend ♥</small>
                  </>
                ) : (
                  <>
                    <span>🎄</span>
                    <strong>Your Christmas Friend</strong>
                    <small>is waiting for you!</small>
                  </>
                )}
              </div>

              {!isRevealed && (
                <canvas
                  ref={canvasRef}
                  className="scratch-canvas"
                  onPointerDown={startScratch}
                  onPointerMove={scratch}
                  onPointerUp={stopScratch}
                  onPointerCancel={stopScratch}
                  style={{ touchAction: "none" }}
                />
              )}
            </div>

            {friend && (
              <p className="scratch-description">
                Your Christmas friend has been revealed!
              </p>
            )}

            <div className="scratch-decoration">
              ✦ MERRY CHRISTMAS ✦
            </div>
          </>
        )}

        {error && (
          <p className="scratch-error">
            {error}
          </p>
        )}
      </div>

      {/* Friend Reveal Popup */}
      {showPopup && (
        <div className="friend-popup-overlay">
          <div className="friend-popup">
            <button
              className="popup-close"
              onClick={() => setShowPopup(false)}
              type="button"
            >
              ×
            </button>

            <div className="popup-gift">🎁</div>

            <p className="scratch-label">
              YOUR SECRET SANTA FRIEND IS
            </p>

            <h2>{friend}</h2>

            <p>Make their Christmas magical!</p>

            <div className="popup-heart">♥</div>
          </div>
        </div>
      )}
    </section>
  );
}
