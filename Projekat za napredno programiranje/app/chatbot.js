// AI Chatbot sa besplatnim Groq API
const GROQ_API_KEY = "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";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Chatbot status
let chatbotOtvoren = false;
let konverzacija = [];

// Toggle chatbot
function toggleChatbot() {
  chatbotOtvoren = !chatbotOtvoren;
  const body = document.getElementById("chatbot-body");
  const toggle = document.getElementById("chatbot-toggle");

  if (chatbotOtvoren) {
    body.classList.remove("collapsed");
    toggle.textContent = "▲";
  } else {
    body.classList.add("collapsed");
    toggle.textContent = "▼";
  }
}

// Unos ključnog handlera
function handleChatEnter(event) {
  if (event.key === "Enter") {
    posaljiPoruku();
  }
}

// Slanje poruke
async function posaljiPoruku() {
  const input = document.getElementById("chat-input");
  const poruka = input.value.trim();

  if (!poruka) return;

  // Prikaz korisničke poruke
  dodajPoruku(poruka, "user");
  input.value = "";

  // Dodavanje u konverzaciju
  konverzacija.push({
    role: "user",
    content: poruka,
  });

  // Prikaz "typing..." indikatora
  const loadingId = dodajPoruku("AI razmišlja...", "loading");

  // Slanje Groq API
  try {
    const odgovor = await poziGroqAPI(poruka);

    // Uklanjanje loading
    document.getElementById(loadingId).remove();

    // Prikaz odgovora
    dodajPoruku(odgovor, "bot");

    // Dodavanje u konverzaciju
    konverzacija.push({
      role: "assistant",
      content: odgovor,
    });
  } catch (error) {
    document.getElementById(loadingId).remove();
    dodajPoruku("Greška: " + error.message, "bot");
  }
}

// Groq API poziv
async function poziGroqAPI(poruka) {
  // Priprema konteksta sa trenutnim podacima
  const kontekst = pripremiKontekst();
  const sistemskaPoruka = {
    role: "system",
    content: `Ti si AI finansijski savjetnik specijalizovan za valutu i kripto. 
        Korisnik koristi aplikaciju za praćenje valuta i portfolia.
        
        ${kontekst}
        
        Tvoj zadatak je da:
        - Analiziraš trendove valuta
        - Daš savjete o portfoliu
        - Objasniš kretanja na tržištu
        - Budeš koncizan (max 3-4 rečenice)
        
        Uvijek odgovaraj na crnogorskom jeziku.`,
  };

  const poruke = [
    sistemskaPoruka,
    ...konverzacija.slice(-10), // Zadnjih 10 poruka za kontekst
    { role: "user", content: poruka },
  ];

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: poruke,
      temperature: 0.7,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || "Groq API greška");
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// Priprema konteksta sa trenutnim podacima
function pripremiKontekst() {
  let kontekst = "TRENUTNO STANJE:\n";

  const podaci = window.istorijski_podaci || istorijski_podaci;

  // Trendovi valuta
  if (podaci && podaci.trendovi) {
    kontekst += "\nTrendovi (7 dana):\n";
    Object.entries(podaci.trendovi)
      .slice(0, 3)
      .forEach(([valuta, trend]) => {
        kontekst += `- ${valuta}: ${trend.promena_procenata > 0 ? "+" : ""}${
          trend.promena_procenata
        }% (${trend.trend})\n`;
      });
  }

  // Portfolio korisnika
  if (typeof ucitajPortfolio === "function") {
    const portfolio = ucitajPortfolio();
    if (portfolio && portfolio.length > 0) {
      kontekst += "\nKorisnički portfolio:\n";
      portfolio.forEach((item) => {
        kontekst += `- ${item.iznos.toFixed(2)} ${item.valuta}\n`;
      });
    }
  }

  // Kripto cijene (ako su učitane)
  if (
    typeof cryptoData !== "undefined" &&
    cryptoData &&
    Object.keys(cryptoData).length > 0
  ) {
    kontekst += "\nCrypto cijene (EUR):\n";
    Object.entries(cryptoData).forEach(([id, data]) => {
      if (typeof CRYPTO_IDS !== "undefined") {
        const info = Object.values(CRYPTO_IDS).find(
          (c) => c.name.toLowerCase() === id
        );
        if (info) {
          kontekst += `- ${info.symbol}: €${data.eur.toFixed(2)} (${
            data.eur_24h_change > 0 ? "+" : ""
          }${data.eur_24h_change.toFixed(2)}%)\n`;
        }
      }
    });
  }

  return kontekst;
}

// Dodavanje poruke u chat
function dodajPoruku(tekst, tip) {
  const messagesDiv = document.getElementById("chat-messages");
  const messageDiv = document.createElement("div");
  const id = "msg-" + Date.now();

  messageDiv.id = id;
  messageDiv.className = `chat-message ${tip}`;
  messageDiv.textContent = tekst;

  messagesDiv.appendChild(messageDiv);

  // Skrolovanje na dno
  messagesDiv.scrollTop = messagesDiv.scrollHeight;

  return id;
}

// Inicijalizacija
document.addEventListener("DOMContentLoaded", function () {
  // Default collapsed
  const chatbotBody = document.getElementById("chatbot-body");
  if (chatbotBody) {
    chatbotBody.classList.add("collapsed");
  }
});

// Exportovanje
window.toggleChatbot = toggleChatbot;
window.posaljiPoruku = posaljiPoruku;
window.handleChatEnter = handleChatEnter;
