(() => {
  const setViewportHeight = () => {
    document.documentElement.style.setProperty("--game-vh", `${window.innerHeight * 0.01}px`);
    document.body.classList.toggle("mobile-game-shell", window.innerWidth <= 740);
  };

  setViewportHeight();
  window.addEventListener("resize", setViewportHeight, { passive: true });
  window.addEventListener("orientationchange", () => setTimeout(setViewportHeight, 120), { passive: true });
})();
