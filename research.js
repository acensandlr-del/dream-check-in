// =========================================================
// research.js — draws the "1 in 250" dot picture
//
// Instead of typing 250 dots into the HTML by hand,
// a loop makes them for us.
// =========================================================

const grid = document.getElementById("dot-grid");

// Pick one random spot for the lit-up dot.
// (That one person could be anyone!)
const litSpot = Math.floor(Math.random() * 250);

for (let i = 0; i < 250; i++) {
  const dot = document.createElement("span");

  if (i === litSpot) {
    dot.className = "lit"; // the CSS makes this one glow yellow
  }

  grid.appendChild(dot);
}
