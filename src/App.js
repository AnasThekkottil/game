import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";


const EMOJIS = ["🍎","🍌","🍇","🍒","🍉","🍋","🍓","🥝","🥑","🍍","🥥","🥕","🌶️","🧀","🍪","🥨","🍩","🍔","🍟","🍕"];

const difficulties = {
  easy: 6,    // 12 cards
  medium: 8,  // 16 cards
  hard: 10    // 20 cards
};

// Fisher–Yates shuffle
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(pairCount) {
  const chosen = EMOJIS.slice(0, pairCount);
  const deck = shuffle([...chosen, ...chosen]).map((value, idx) => ({
    id: idx,
    value,
    matched: false
  }));
  return deck;
}

export default function App() {
  const [difficulty, setDifficulty] = useState("medium");
  const pairCount = useMemo(() => difficulties[difficulty], [difficulty]);

  const [deck, setDeck] = useState(() => buildDeck(pairCount));
  const [flipped, setFlipped] = useState([]);       // array of indices currently face-up but not matched (max 2)
  const [lock, setLock] = useState(false);          // lock board during check
  const [attempts, setAttempts] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);

  const [running, setRunning] = useState(false);    // timer running
  const [time, setTime] = useState(0);              // seconds
  const timerRef = useRef(null);

  // Build (or rebuild) deck on difficulty change / restart
  useEffect(() => {
    resetGame(difficulty, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [difficulty]);

  // Timer effect
  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(() => setTime(t => t + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [running]);

  // Start timer on first flip
  useEffect(() => {
    if (!running && flipped.length === 1 && attempts === 0 && matchedPairs === 0) {
      setRunning(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped]);

  // Win detection: all pairs matched
  useEffect(() => {
    if (matchedPairs === pairCount) {
      setRunning(false);
      clearInterval(timerRef.current);
    }
  }, [matchedPairs, pairCount]);

  const handleCardClick = (index) => {
    if (lock) return;
    // ignore clicks on already flipped or matched
    if (flipped.includes(index) || deck[index].matched) return;

    setFlipped(prev => {
      const next = [...prev, index];
      // If two cards flipped, evaluate
      if (next.length === 2) {
        setLock(true);
        setAttempts(a => a + 1);

        const [i1, i2] = next;
        const match = deck[i1].value === deck[i2].value;

        setTimeout(() => {
          if (match) {
            setDeck(d =>
              d.map((c, i) =>
                i === i1 || i === i2 ? { ...c, matched: true } : c
              )
            );
            setMatchedPairs(m => m + 1);
          }
          setFlipped([]);  // either way, clear temporary flips
          setLock(false);
        }, match ? 400 : 800); // shorter delay on match, longer on mismatch for clarity
      }
      return next;
    });
  };

  const resetGame = (level = difficulty, silent = false) => {
    clearInterval(timerRef.current);
    setDeck(buildDeck(difficulties[level]));
    setFlipped([]);
    setLock(false);
    setAttempts(0);
    setMatchedPairs(0);
    setTime(0);
    setRunning(false);
    if (!silent) {
      // small accessibility cue
      // (no alert popups; UI shows fresh state)
    }
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const ss = (s % 60).toString().padStart(2, "0");
    return `${m}:${ss}`;
  };

  const totalCards = pairCount * 2;

  return (
    <div className="app">
      <header className="topbar">
        <h1>🧠 Memory Match</h1>

        <div className="controls">
          <label>
            Difficulty{" "}
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              aria-label="Select difficulty"
            >
              <option value="easy">Easy (12)</option>
              <option value="medium">Medium (16)</option>
              <option value="hard">Hard (20)</option>
            </select>
          </label>

          <button className="btn" onClick={() => resetGame()}>↺ Restart</button>
        </div>

        <div className="stats">
          <div className="stat">
            <span className="label">Time</span>
            <span className="value">{formatTime(time)}</span>
          </div>
          <div className="stat">
            <span className="label">Attempts</span>
            <span className="value">{attempts}</span>
          </div>
          <div className="stat">
            <span className="label">Matched</span>
            <span className="value">{matchedPairs}/{pairCount}</span>
          </div>
        </div>
      </header>

      <main>
        <section
          className={`grid grid-${totalCards}`}
          aria-label="Memory cards grid"
        >
          {deck.map((card, index) => {
            const isFlipped = card.matched || flipped.includes(index);
            return (
              <button
                key={card.id}
                className={`card ${isFlipped ? "flipped" : ""} ${card.matched ? "matched" : ""}`}
                onClick={() => handleCardClick(index)}
                disabled={lock || card.matched}
                aria-label={isFlipped ? `Card ${index + 1} ${card.value}` : `Hidden card ${index + 1}`}
              >
                <div className="inner">
                  <div className="face front">?</div>
                  <div className="face back" aria-hidden={!isFlipped}>
                    {card.value}
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Win Banner */}
        {matchedPairs === pairCount && (
          <div className="win-banner" role="status" aria-live="polite">
            <h2>🎉 You Win!</h2>
            <p>
              Time: <strong>{formatTime(time)}</strong> · Attempts:{" "}
              <strong>{attempts}</strong>
            </p>
            <button className="btn primary" onClick={() => resetGame()}>
              Play Again
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
