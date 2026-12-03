import { startApp } from "./js/main.js";

// Keep startup errors visible to the user instead of leaving a blank page.
try {
  startApp();
} catch (error) {
  console.error(error);
  const box = document.getElementById("status");
  if (box) {
    box.hidden = false;
    box.className = "status status-error";
    box.textContent = "Appen kunde inte starta. Ladda om sidan.";
  }
}

// Promise rejections can happen outside a try/catch, so log them at the window level too.
window.addEventListener("unhandledrejection", (event) => console.error(event.reason));
