// =========================================================
// checkin.js — makes the Check-in page work
//
// Big idea:
//   1. You fill out a form.
//   2. We save your answer in localStorage (a small storage
//      box inside your browser — nothing goes to a server).
//   3. We redraw the 7 circles so you can see your week.
// =========================================================


// ---------- 1. Where we keep the data ----------

// The name of our "box" in localStorage.
const STORAGE_KEY = "dreamCheckins";

// All entries live in one object, sorted by night:
// {
//   "2026-12-01": { stress: 4, hours: 6, dream: "yes", mood: 2 },
//   "2026-12-02": { stress: 2, hours: 8, dream: "no" }
// }

// Read everything we have saved so far.
// "try / catch" means: try this, and if the browser blocks storage
// (for example in a private window), don't crash. Just start empty.
function loadEntries() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    // localStorage only stores text, so we turn the text back into an object.
    // If nothing is saved yet, start with an empty object.
    return saved ? JSON.parse(saved) : {};
  } catch (error) {
    return {};
  }
}

// Save everything back. Returns true if it worked, false if not.
function saveEntries(entries) {
  try {
    // Turn the object into text so localStorage can store it.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch (error) {
    return false;
  }
}


// ---------- 2. Which night does a check-in belong to? ----------

// Turn a date into a short label like "2026-12-02".
function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0"); // months start at 0
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// College students don't go to bed at 10 p.m.!
// So we move the clock back a few hours before picking the date:
//   - Night form at 2 a.m. → minus 6 hours → still counts as last night.
//   - Morning form at 9 a.m. → minus 18 hours → counts as last night too.
// That way the night answers and the morning answers land on the same day.
function nightKey(hoursBack) {
  const shifted = new Date(Date.now() - hoursBack * 60 * 60 * 1000);
  return dateKey(shifted);
}


// ---------- 3. Show the slider numbers as you drag ----------

// When a slider moves, copy its number into the label next to it.
function connectSlider(sliderId, valueId) {
  const slider = document.getElementById(sliderId);
  const valueText = document.getElementById(valueId);
  slider.addEventListener("input", function () {
    valueText.textContent = slider.value;
  });
}

connectSlider("stress", "stress-value");
connectSlider("mood", "mood-value");


// ---------- 4. Saving the night form ----------

document.getElementById("night-form").addEventListener("submit", function (event) {
  event.preventDefault(); // stop the page from reloading

  const entries = loadEntries();
  const key = nightKey(6);

  // Keep anything already saved for this night (like a mood), then add the night answers.
  entries[key] = entries[key] || {};
  entries[key].stress = Number(document.getElementById("stress").value);
  entries[key].hours = Number(document.getElementById("hours").value);
  entries[key].dream = document.querySelector('input[name="dream"]:checked').value;

  const message = document.getElementById("night-message");
  if (saveEntries(entries)) {
    message.textContent = "Saved. Sleep well! 🌙";
  } else {
    message.textContent = "This browser won't let the page save. Try a normal (not private) window.";
  }
  drawWeek();
});


// ---------- 5. Saving the morning form ----------

document.getElementById("morning-form").addEventListener("submit", function (event) {
  event.preventDefault();

  const entries = loadEntries();
  const key = nightKey(18); // the morning goes with the night you just slept

  entries[key] = entries[key] || {};
  entries[key].mood = Number(document.getElementById("mood").value);

  const message = document.getElementById("morning-message");
  if (saveEntries(entries)) {
    message.textContent = "Saved. Have a good day! ☀️";
  } else {
    message.textContent = "This browser won't let the page save. Try a normal (not private) window.";
  }
  drawWeek();
});


// ---------- 6. Picking a color for each circle ----------

// Five colors from "rough night" to "good morning".
// Index 0 is dark purple (high stress), index 4 is light yellow (good mood).
const COLORS = ["#4B2E83", "#6E58A8", "#9E98C9", "#D9CFA0", "#FFF3B0"];

function colorFor(entry) {
  // Turn stress around so 5 = calm (stress 1) and 1 = very stressed (stress 5).
  // Now for both numbers, higher means "better."
  const scores = [];
  if (entry.stress) scores.push(6 - entry.stress);
  if (entry.mood) scores.push(entry.mood);

  if (scores.length === 0) return null; // nothing saved for this night

  // Average the scores (1 to 5), then round to a whole number.
  const total = scores.reduce(function (sum, n) { return sum + n; }, 0);
  const average = Math.round(total / scores.length);

  return COLORS[average - 1]; // score 1 → COLORS[0], score 5 → COLORS[4]
}


// ---------- 7. Drawing the last 7 nights ----------

function drawWeek() {
  const entries = loadEntries();
  const row = document.getElementById("week-row");
  row.innerHTML = ""; // clear the old circles

  // Count backward: 6 nights ago, 5 nights ago ... last night.
  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    const night = new Date(Date.now() - 6 * 60 * 60 * 1000); // same shift as the night form
    night.setDate(night.getDate() - daysAgo);

    const entry = entries[dateKey(night)];
    const color = entry ? colorFor(entry) : null;

    // Build: <li class="day"><span class="dot"></span>Mon</li>
    const item = document.createElement("li");
    item.className = "day";

    const dot = document.createElement("span");
    dot.className = "dot";
    if (color) {
      dot.classList.add("filled");
      dot.style.background = color;
    }

    // A short weekday name like "Mon" shows under the circle.
    const dayName = night.toLocaleDateString(undefined, { weekday: "short" });

    // A text description for screen readers and for hovering with the mouse.
    dot.title = describe(dayName, entry);
    dot.setAttribute("role", "img");
    dot.setAttribute("aria-label", dot.title);

    item.appendChild(dot);
    item.appendChild(document.createTextNode(dayName));
    row.appendChild(item);
  }
}

// Builds a sentence like "Mon: stress 4, slept 6 hours, remembered a dream, mood 2".
function describe(dayName, entry) {
  if (!entry) return dayName + ": no check-in";
  const parts = [];
  if (entry.stress) parts.push("stress " + entry.stress);
  if (entry.hours !== undefined) parts.push("slept " + entry.hours + " hours");
  if (entry.dream) parts.push(entry.dream === "yes" ? "remembered a dream" : "no dream remembered");
  if (entry.mood) parts.push("mood " + entry.mood);
  return dayName + ": " + parts.join(", ");
}


// ---------- 8. Clear my data ----------

// Clicking "Clear my data" doesn't delete right away.
// It shows a small "Yes, delete / Cancel" question on the page first.
const confirmBox = document.getElementById("confirm-clear");

document.getElementById("clear-button").addEventListener("click", function () {
  confirmBox.hidden = false; // show the question
});

document.getElementById("confirm-no").addEventListener("click", function () {
  confirmBox.hidden = true; // hide it again, nothing deleted
});

document.getElementById("confirm-yes").addEventListener("click", function () {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    // storage is blocked, so there is nothing saved to delete
  }
  confirmBox.hidden = true;
  drawWeek();
});


// ---------- 9. Start ----------

// Draw the circles as soon as the page opens.
drawWeek();
