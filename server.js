/* =========================================================
   KAAL voice assistant - fixed client script
   build 2026-12-01 · v5
   Replace the old server.js in the repo with this file.
   index.html stays the same: <script src="server.js"></script>
   Uses the existing elements: #micBtn, .wrapped, #h1
   ========================================================= */

/* ---------- settings ---------- */
const LANG = "en-IN";   // use "bn-IN" if you speak Bengali

/* ---------- elements ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const micBtn = document.querySelector("#micBtn") || document.querySelector(".wrapped");
const statusEl = document.querySelector("#h1");

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
  console.log(text);
}

if (!SR) {
  setStatus("This browser has no speech recognition. Use Chrome or Edge.");
  console.error("SpeechRecognition is undefined in this browser.");
}
if (!micBtn) console.error("Element #micBtn / .wrapped not found");
if (micBtn) micBtn.style.cursor = "pointer";

/* ---------- speech output ---------- */
let voices = [];
function loadVoices() {
  voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
}
loadVoices();
if (window.speechSynthesis && "onvoiceschanged" in window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickVoice() {
  if (!voices.length) loadVoices();
  return (
    voices.find(v => v.lang === LANG) ||
    voices.find(v => (v.lang || "").replace("_", "-").toLowerCase() === LANG.toLowerCase()) ||
    voices.find(v => (v.lang || "").replace("_", "-").toLowerCase().startsWith(LANG.slice(0, 2))) ||
    null
  );
}

function speak(text, done) {
  const synth = window.speechSynthesis;
  if (!synth) {
    if (done) done();
    return;
  }

  // Chrome gets stuck in a paused state and then speaks nothing at all.
  // cancel() + resume() before every utterance clears that.
  synth.cancel();
  if (synth.paused) synth.resume();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = LANG;          // "en" is not a real language tag - some
  utter.rate = 1;             // systems then pick no voice and stay silent
  utter.pitch = 1;
  utter.volume = 1;
  const voice = pickVoice();
  if (voice) utter.voice = voice;

  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    if (done) done();
  };
  utter.onend = finish;
  utter.onerror = (e) => {
    console.error("Speech output error:", e.error || e);
    finish();
  };
  setTimeout(finish, 1500 + text.length * 100); // safety net

  // Chrome drops an utterance started in the same tick as cancel().
  setTimeout(() => synth.speak(utter), 80);
}

/* ---------- recognition state ---------- */
let recognition = null;
let listening = false;
let keepListening = false;
let speaking = false;
let fatalError = false;   // a mic error we should keep showing

// Speak without the mic recording our own voice.
function say(text) {
  if (recognition && listening) {
    speaking = true;
    try { recognition.abort(); } catch (e) { /* ignore */ }
    setTimeout(() => {
      speaking = false;
      speak(text, () => { if (keepListening) startListening(); });
    }, 120);
  } else {
    speak(text);
  }
}

/* ---------- opening links ---------- */
function openUrl(url) {
  const win = window.open(url, "_blank");
  if (win) return true;

  // Popup blocked - leave a link the user can click.
  console.warn("Popup blocked:", url);
  if (statusEl) {
    statusEl.textContent = "";
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Open " + url;
    statusEl.appendChild(a);
  }
  return false;
}

function isMobile() {
  return /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
}

// Try a phone app link, fall back to the website. Never navigate this
// page away - that is what made the assistant vanish on "open youtube".
// On a desktop browser the app link is useless, so go straight to the web.
function openAppOrWeb(appUrl, webUrl) {
  if (!appUrl || !isMobile() || /^https?:/i.test(appUrl)) {
    return openUrl(webUrl);
  }
  let left = false;
  window.addEventListener("pagehide", () => { left = true; }, { once: true });
  const timer = setTimeout(() => {
    if (!left) openUrl(webUrl);
  }, 1200);
  window.location.href = appUrl;
  setTimeout(() => clearTimeout(timer), 3000);
  return true;
}

/* ---------- commands ---------- */
function handle(raw) {
  const command = raw.toLowerCase().trim();
  console.log("COMMAND:", command);

  if (/\bsearch\b.*\byoutube\b|\byoutube\b.*\bsearch\b/.test(command)) {
    const query = command
      .replace(/\bsearch\b/g, "")
      .replace(/\bin\b/g, "")
      .replace(/\byoutube\b/g, "")
      .trim();
    if (!query) {
      say("What should I search on YouTube?");
      return;
    }
    say("Searching YouTube for " + query);
    openAppOrWeb(
      "youtube://www.youtube.com/results?search_query=" + encodeURIComponent(query),
      "https://www.youtube.com/results?search_query=" + encodeURIComponent(query)
    );
    return;
  }

  if (/\bhello\b|\bhi\b|\bhey\b|jarvis/.test(command)) {
    say("Hello, I am KAAL, your assistant");
    return;
  }

  if (/\bopen\b.*\byoutube\b|\byoutube\b/.test(command)) {
    say("Opening YouTube");
    openAppOrWeb("https://www.youtube.com/", "https://www.youtube.com/");
    return;
  }

  if (/\bopen\b.*\bfacebook\b|\bfacebook\b|ফেসবুক/.test(command)) {
    say("Opening Facebook");
    openUrl("https://www.facebook.com/");
    return;
  }

  if (/\b(date|today)\b|তারিখ|আজ/.test(command)) {
    const date = new Date().toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric"
    });
    setStatus(date);
    say("Today's date is " + date);
    return;
  }

  if (/\btime\b|সময়/.test(command)) {
    const time = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit", minute: "2-digit"
    });
    setStatus(time);
    say("The time is " + time);
    return;
  }

  if (/\bsearch\b|\bgoogle\b/.test(command)) {
    const query = command.replace(/\b(search|google|for)\b/g, "").trim();
    if (!query) {
      say("What should I search?");
      return;
    }
    say("Searching for " + query);
    openUrl("https://www.google.com/search?q=" + encodeURIComponent(query));
    return;
  }

  // Do not fire a Google search for every stray sound (the old code did).
  say("Sorry, I did not understand");
}

/* ---------- recognition ---------- */
function createRecognition() {
  const r = new SR();
  r.lang = LANG;
  r.continuous = true;
  r.interimResults = true;
  r.maxAlternatives = 1;

  r.onstart = () => {
    listening = true;
    fatalError = false;
    setStatus("Listening...");
  };

  r.onspeechstart = () => setStatus("Hearing you...");

  r.onresult = (event) => {
    let finalText = "";
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) finalText += res[0].transcript;
      else interim += res[0].transcript;
    }
    if (interim) setStatus(interim);
    if (finalText.trim()) {
      const text = finalText.trim();
      setStatus("You said: " + text);
      // No setTimeout here: it loses the click gesture and the popup
      // blocker then kills window.open().
      handle(text);
    }
  };

  r.onerror = (event) => {
    const code = event.error;
    console.error("Speech error:", code);

    if (code === "aborted") return;
    if (code === "no-speech") { setStatus("Listening... (say something)"); return; }

    if (code === "not-allowed" || code === "service-not-allowed") {
      keepListening = false;
      fatalError = true;
      setStatus("Microphone blocked - allow the mic for this site");
      console.error(
        "Click the padlock icon > Site settings > Microphone > Allow, " +
        "then reload. Also check the Windows/Mac microphone permission for Chrome."
      );
      return;
    }
    if (code === "audio-capture") {
      keepListening = false;
      fatalError = true;
      setStatus("No microphone found");
      return;
    }
    if (code === "network") {
      setStatus("Network error in speech recognition");
      console.error("Chrome sends the audio to Google for recognition.");
      return;
    }
    setStatus("Speech error: " + code);
  };

  r.onend = () => {
    listening = false;
    if (keepListening && !speaking) {
      try { r.start(); } catch (e) { console.error("Restart failed:", e.name); }
    } else if (!speaking && !fatalError) {
      // keep an error message on screen instead of overwriting it
      setStatus("Click and speak...");
    }
  };

  return r;
}

function startListening() {
  if (!SR) return;
  if (listening) return;             // avoids InvalidStateError
  keepListening = true;
  if (!recognition) recognition = createRecognition();
  try {
    recognition.start();
  } catch (e) {
    if (e.name === "InvalidStateError") {
      listening = true;
    } else {
      setStatus("Could not start the microphone");
      console.error("start() failed:", e.name, e.message);
    }
  }
}

function stopListening() {
  keepListening = false;
  if (recognition && listening) recognition.stop();
  setStatus("Click and speak...");
}

/* ---------- wiring ---------- */
if (micBtn) {
  micBtn.addEventListener("click", () => {
    // keepListening, not listening: while the assistant is talking the mic
    // is paused, and a click then must still switch it off.
    if (keepListening) stopListening();
    else startListening();
  });
}

// Speech synthesis needs one user gesture before it will make a sound.
// The click on the mic button covers that.
console.log("KAAL ready · build 2026-12-01 v5 · SpeechRecognition:",
  SR ? "available" : "missing", "· voices:", voices.length);
