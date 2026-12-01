const recognition = new (
  window.SpeechRecognition || window.webkitSpeechRecognition
)();

recognition.lang = "en-IN";
recognition.continuous = false;

const btn = document.querySelector("#click");
const output = document.querySelector("#output");

function speak(text) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  window.speechSynthesis.speak(utterance);
}

function handle(command) {
  command = command.toLowerCase().trim();
  console.log("COMMAND:", command);
  if (command.includes("youtube") || command.includes("ইউটিউব")) {
    speak("Opening YouTube");
    window.open("https://www.youtube.com", "_blank");
  } else if (command.includes("facebook") || command.includes("ফেসবুক")) {
    speak("Opening Facebook");
    window.open("https://www.facebook.com", "_blank");
  } else if (command.includes("chat gpt") || command.includes("chatGPT")) {
    speak("Opening ChatGPT");
    window.open("https://www.chatgpt.com", "_blank");
  } else if (command.includes("today date") || command.includes("date")) {
    const now = new Date();
    const date = now.toLocaleDateString("en-IN");
    output.textContent = date;
    speak(`today date is ${date}`);
  } else if (command.includes("time") || command.includes("Time")) {
    const now = new Date();
    const time = now.toLocaleTimeString("en-IN");
    output.textContent = time;
    speak(`today date is ${time}`);
  } else if (command.includes("search") || command.includes("সার্চ")) {
    let query = command.replace(/search|সার্চ/g, "").trim();

    if (!query) {
      speak("What should I search?");
      return;
    }

    speak(`Searching ${query}`);
    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      "_blank",
    );
  } else {
    speak("Sorry, I can't understand");
  }
}

btn.addEventListener("click", () => {
  recognition.start();
  console.log("mic started...");
  speak("I am ready to work!");
});
setTimeout(() => {
  recognition.start();
}, 1000);

recognition.onresult = (event) => {
  const transcript = event.results[event.results.length - 1][0].transcript;
  console.log("You said", transcript);
  output.textContent = transcript;
  setTimeout(() => {
    output.textContent = "You said....";
  }, 5000);
  setTimeout(() => {
    handle(transcript);
  }, 500);
};

recognition.onspeechstart = () => {
  output.textContent = "🗣️ Speaking...";
};
recognition.onerror = (event) => {
  console.error("Speech Error:", event.error);
  speak("Microphone is not working");
};
// recognition.onend = () => {
//   recognition.start();
// };
