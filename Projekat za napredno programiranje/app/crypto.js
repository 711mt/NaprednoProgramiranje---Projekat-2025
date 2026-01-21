// Upravljanje kripto valutama sa besplatnim CoinGecko API-jem
let cryptoChart = null;
let cryptoData = {};

// CoinGecko API endpoint (bez API ključa)
const COINGECKO_API = "https://api.coingecko.com/api/v3";

// Lista kripto valuta za praćenje
const CRYPTO_IDS = {
  bitcoin: { symbol: "BTC", name: "Bitcoin", color: "#f7931a" },
  ethereum: { symbol: "ETH", name: "Ethereum", color: "#627eea" },
  tether: { symbol: "USDT", name: "Tether", color: "#26a17b" },
  binancecoin: { symbol: "BNB", name: "Binance Coin", color: "#f3ba2f" },
};

// Učitavanje kripto podataka
async function ucitajCryptoPodatke() {
  try {
    const ids = Object.keys(CRYPTO_IDS).join(",");

    // Trenutne cijene i 24h promjene
    const response = await fetch(
      `${COINGECKO_API}/simple/price?ids=${ids}&vs_currencies=eur&include_24hr_change=true`
    );

    if (!response.ok) {
      throw new Error("CoinGecko API greška");
    }

    cryptoData = await response.json();

    // Prikaz kartica
    prikaziCryptoKartice();

    // Učitaj istorijske podatke za grafik
    ucitajCryptoIstoriju();
  } catch (error) {
    console.error("Greška pri učitavanju kripto podataka:", error);
    document.getElementById("crypto-grid").innerHTML =
      '<p style="color:#ef4444; text-align:center;">Greška pri učitavanju kripto podataka. Provjerite internet konekciju.</p>';
  }
}

// Prikaz kripto kartica
function prikaziCryptoKartice() {
  const grid = document.getElementById("crypto-grid");
  grid.innerHTML = "";

  Object.entries(CRYPTO_IDS).forEach(([id, info]) => {
    const data = cryptoData[id];
    if (!data) return;

    const cijena = data.eur;
    const promjena = data.eur_24h_change;
    const promjenaClass = promjena >= 0 ? "up" : "down";
    const promjenaZnak = promjena >= 0 ? "+" : "";

    const card = document.createElement("div");
    card.className = "crypto-card";
    card.style.background = `linear-gradient(135deg, ${info.color} 0%, ${info.color}dd 100%)`;

    card.innerHTML = `
            <h3>${info.symbol}</h3>
            <div style="font-size: 14px; opacity: 0.9; margin-bottom: 10px;">${
              info.name
            }</div>
            <div class="crypto-price">€${cijena.toFixed(2)}</div>
            <div class="crypto-change ${promjenaClass}">
                ${promjenaZnak}${promjena.toFixed(2)}% (24h)
            </div>
        `;

    grid.appendChild(card);
  });
}

// Učitavanje istorijskih podataka (7 dana)
async function ucitajCryptoIstoriju() {
  try {
    const datasets = [];

    for (const [id, info] of Object.entries(CRYPTO_IDS)) {
      const response = await fetch(
        `${COINGECKO_API}/coins/${id}/market_chart?vs_currency=eur&days=7`
      );

      if (!response.ok) continue;

      const data = await response.json();
      const prices = data.prices.map(([timestamp, price]) => ({
        x: new Date(timestamp),
        y: price,
      }));

      datasets.push({
        label: info.symbol,
        data: prices,
        borderColor: info.color,
        backgroundColor: info.color + "20",
        borderWidth: 2,
        tension: 0.4,
        fill: false,
      });
    }

    nacrtajCryptoGrafik(datasets);
  } catch (error) {
    console.error("Greška pri učitavanju kripto istorije:", error);
  }
}

// Crtanje kripto grafikona
function nacrtajCryptoGrafik(datasets) {
  const canvas = document.getElementById("cryptoChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  if (cryptoChart) {
    cryptoChart.destroy();
  }

  cryptoChart = new Chart(ctx, {
    type: "line",
    data: {
      datasets: datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        title: {
          display: true,
          text: "Crypto cijene - Posljednjih 7 dana (EUR)",
          font: {
            size: 16,
            weight: "bold",
          },
        },
        legend: {
          display: true,
          position: "bottom",
        },
        tooltip: {
          backgroundColor: "rgba(0,0,0,0.8)",
          callbacks: {
            label: function (context) {
              return (
                context.dataset.label + ": €" + context.parsed.y.toFixed(2)
              );
            },
          },
        },
      },
      scales: {
        x: {
          type: "time",
          time: {
            unit: "day",
            displayFormats: {
              day: "MMM d",
            },
          },
          title: {
            display: true,
            text: "Datum",
            font: { weight: "bold" },
          },
        },
        y: {
          beginAtZero: false,
          title: {
            display: true,
            text: "Cijena (EUR)",
            font: { weight: "bold" },
          },
          ticks: {
            callback: function (value) {
              return "€" + value.toFixed(2);
            },
          },
        },
      },
    },
  });
}

// Auto-refresh svakih 60 sekundi
let cryptoRefreshInterval = null;

function zapocniCryptoRefresh() {
  // Inicijalno učitavanje
  ucitajCryptoPodatke();

  // Refresh svakih 60 sekundi
  cryptoRefreshInterval = setInterval(() => {
    ucitajCryptoPodatke();
  }, 60000);
}

function zaustaviCryptoRefresh() {
  if (cryptoRefreshInterval) {
    clearInterval(cryptoRefreshInterval);
    cryptoRefreshInterval = null;
  }
}

// Inicijalizacija
document.addEventListener("DOMContentLoaded", function () {
  // Pokretanje refresh kad se otvori kripto tab
  const cryptoTab = document.querySelector('[data-tab="tab-crypto"]'); // ← ISPRAVKA!

  if (cryptoTab) {
    cryptoTab.addEventListener("click", () => {
      if (!cryptoRefreshInterval) {
        zapocniCryptoRefresh();
      }
    });
  }
});

// Čišćenje pri zatvaranju stranice
window.addEventListener("beforeunload", () => {
  zaustaviCryptoRefresh();
});

// Exportovanje
window.ucitajCryptoPodatke = ucitajCryptoPodatke;
window.CRYPTO_IDS = CRYPTO_IDS;
window.cryptoData = cryptoData;
