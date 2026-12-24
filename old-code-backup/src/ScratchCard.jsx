
import { useRef, useState, useEffect } from "react";
import "./ScratchCard.css";

function ScratchCard({ recipient, onBack }) {
  const canvasRef = useRef(null);
  const [revealed, setRevealed] = useState(false);
  const [scratching, setScratching] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#c9a45c";
    ctx.fillRect(0, 0, rect.width, rect.height);

    ctx.fillStyle = "#7c1b22";
    ctx.font = "bold 22px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("✦ SCRATCH HERE ✦", rect.width / 2, rect.height / 2);

    ctx.font = "15px Arial";
    ctx.fillStyle = "#fff5df";
    ctx.fillText("Reveal your Secret Santa", rect.width / 2, rect.height / 2 + 30);

  }, []);

  const scratch = (event) => {
    if (!scratching || revealed) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    const imageData = ctx.getImageData(
      0, 0, canvas.width, canvas.height
    );

    let transparent = 0;

    for (let i = 3; i < imageData.data.length; i += 4) {
      if (imageData.data[i] === 0) transparent++;
    }

    if (transparent / (imageData.data.length / 4) > 0.45) {
      setRevealed(true);
    }
  };

  return (
    <main className="scratch-page">
      <div className="scratch-content">
        <p className="scratch-eyebrow">🎄 CHRISTMAS 2026 🎄</p>

        <h1>Your Secret Santa</h1>

        <p className="scratch-description">
          A little surprise is waiting for you!
          Scratch the golden card to reveal your Santa.
        </p>

        <div className="gift-card">
          <div className="gift-card-inner">
            <span className="gift-icon">🎅</span>
            <p>Your Secret Santa is...</p>

            <h2>{revealed ? recipient : "??????"}</h2>

            <span className="gift-stars">✦ ✧ ✦</span>
          </div>

          {!revealed && (
            <canvas
              ref={canvasRef}
              className="scratch-canvas"
              onPointerDown={(e) => {
                setScratching(true);
                e.currentTarget.setPointerCapture(e.pointerId);
                scratch(e);
              }}
              onPointerMove={scratch}
              onPointerUp={() => setScratching(false)}
              onPointerCancel={() => setScratching(false)}
            />
          )}
        </div>

        {revealed ? (
          <p className="scratch-secret">
            🤫 Keep your Santa a secret!
          </p>
        ) : (
          <p className="scratch-hint">
            👆 Use your finger or mouse to scratch
          </p>
        )}

        <button className="scratch-back" onClick={onBack}>
          ← Back
        </button>
      </div>
    </main>
  );
}

export default ScratchCard;
