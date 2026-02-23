# Hydration Hustle  
### Mission-Driven Browser Game Prototype (HTML, CSS, JavaScript)

Hydration Hustle is a responsive, mobile-first browser game prototype built to simulate engagement around charity: water’s mission of providing clean drinking water globally.

The project demonstrates core front-end engineering skills including DOM manipulation, collision detection, state management, animation, and responsive UI design — all implemented in vanilla JavaScript without external libraries.

---

## 🎯 Project Objective

Design and prototype a gamified awareness experience for college students that:

- Translates mission impact into interactive feedback
- Encourages repeat engagement through milestone rewards
- Demonstrates full game-state lifecycle (start → play → pause → end → reset)

---

## 🛠️ Tech Stack

- **HTML5** – semantic layout and structured UI
- **CSS3** – responsive design, animations, and brand-aligned styling
- **Vanilla JavaScript (ES6)** – game loop, collision detection, timers, state logic
- No frameworks or external libraries

---

## ⚙️ Core Engineering Concepts Demonstrated

### 1. State Management
Global state variables track:
- Score
- Timer
- Progress (0–100%)
- Streak
- Milestones reached
- Running / paused states

UI re-renders based on state changes.

---

### 2. Game Loop Architecture

Implemented using `requestAnimationFrame()` for smooth animation timing.

- Delta time calculation for consistent drop movement
- Object array tracking for dynamic DOM elements
- Frame-by-frame collision detection

---

### 3. Collision Detection

Bounding box intersection logic:

```js
function intersects(a, b) {
  return !(
    a.right < b.left ||
    a.left > b.right ||
    a.bottom < b.top ||
    a.top > b.bottom
  );
}
```

---

## Release Notes

### v0.1.1 - 2026-02-23

- Added GitHub Pages/Jekyll dependency configuration (`Gemfile`).
- Added Jekyll site config with `jekyll-theme-primer` in `_config.yml`.
- Pinned versions compatible with `github-pages`/Jekyll build environment.

### v0.1.0 - 2026-02-23

- Added initial browser game implementation files.
- Added base styling and interaction logic.
- Updated project documentation.
}