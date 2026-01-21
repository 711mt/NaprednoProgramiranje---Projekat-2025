const API_KEY = "b7fb595c8d2e515420a13859";

const SVE_VALUTE = [
  "USD",
  "GBP",
  "CHF",
  "JPY",
  "CNY",
  "AUD",
  "CAD",
  "SEK",
  "NZD",
  "MXN",
  "SGD",
  "HKD",
  "NOK",
  "KRW",
  "INR",
  "BRL",
  "RUB",
  "ZAR",
  "TRY",
  "CZK",
];

const TOP_3_VALUTE = ["USD", "GBP", "CHF"];
const VALUTE_ZA_GRAFIK = ["USD", "GBP", "CHF", "AUD", "CAD"];

let istorijski_podaci = null;

// Učitavanje aplikacije
document.addEventListener("DOMContentLoaded", async () => {
  // Inicijalizovanje tabova
  inicijalizujTabove();

  // Učitavanje podataka
  await ucitaj_istorijske_podatke();
  popuni_dropdowne();

  if (istorijski_podaci && istorijski_podaci.trendovi) {
    prikaži_trendove();
  } else {
    console.warn("Trendovi nisu dostupni");
  }

  // Event listeneri
  document.getElementById("iznos").addEventListener("input", konvertuj);
  document.getElementById("od-valute").addEventListener("change", konvertuj);
  document.getElementById("u-valutu").addEventListener("change", konvertuj);
  konvertuj();
});

function inicijalizujTabove() {
  const tabButtons = document.querySelectorAll(".tab-btn");

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Uklanjanje active sa svih
      tabButtons.forEach((btn) => btn.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((content) => {
        content.classList.remove("active");
      });

      // Dodavanje active na klik
      button.classList.add("active");
      const tabId = button.getAttribute("data-tab");
      document.getElementById(tabId).classList.add("active");
    });
  });
}

async function ucitaj_istorijske_podatke() {
  try {
    const response = await fetch("data.json");

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const podaci = await response.json();
    istorijski_podaci = podaci;

    if (podaci.datum_ažuriranja) {
      document.getElementById("datum-azuriranja").textContent =
        podaci.datum_ažuriranja;
    }

    if (podaci.istorija && podaci.istorija.length > 0) {
      nacrtaj_grafik(podaci.istorija);
    } else {
      console.warn("Nema istorije za grafik");
    }
  } catch (error) {
    console.error("Greška pri učitavanju podataka:", error);
  }
}

function popuni_dropdowne() {
  const od_select = document.getElementById("od-valute");
  const u_select = document.getElementById("u-valutu");

  od_select.innerHTML = '<option value="EUR" selected>EUR (Euro)</option>';
  u_select.innerHTML = "";

  let dostupne_valute = new Set();

  if (
    istorijski_podaci &&
    istorijski_podaci.istorija &&
    istorijski_podaci.istorija.length > 0
  ) {
    const prvi_dan = istorijski_podaci.istorija[0];
    for (let valuta in prvi_dan) {
      if (valuta !== "datum") {
        dostupne_valute.add(valuta);
      }
    }
  }

  const sortirane = Array.from(dostupne_valute).sort();

  sortirane.forEach((valuta) => {
    const option1 = document.createElement("option");
    option1.value = valuta;
    option1.textContent = valuta;
    od_select.appendChild(option1);

    const option2 = document.createElement("option");
    option2.value = valuta;
    option2.textContent = valuta;
    if (valuta === "USD") option2.selected = true;
    u_select.appendChild(option2);
  });
}

function konvertuj() {
  const iznos = parseFloat(document.getElementById("iznos").value) || 1;
  const od = document.getElementById("od-valute").value;
  const u = document.getElementById("u-valutu").value;

  try {
    if (
      istorijski_podaci &&
      istorijski_podaci.istorija &&
      istorijski_podaci.istorija.length > 0
    ) {
      const poslednji_dan =
        istorijski_podaci.istorija[istorijski_podaci.istorija.length - 1];

      if (od === "EUR" && u in poslednji_dan) {
        const vrednost = poslednji_dan[u];
        const rezultat = (iznos * vrednost).toFixed(2);
        document.getElementById(
          "rezultat-tekst"
        ).textContent = `${iznos} ${od} = ${rezultat} ${u}`;
      } else if (
        od !== "EUR" &&
        u !== "EUR" &&
        od in poslednji_dan &&
        u in poslednji_dan
      ) {
        const vrednost_od = poslednji_dan[od];
        const vrednost_u = poslednji_dan[u];
        const rezultat = (iznos * (vrednost_u / vrednost_od)).toFixed(2);
        document.getElementById(
          "rezultat-tekst"
        ).textContent = `${iznos} ${od} = ${rezultat} ${u}`;
      } else if (od === u) {
        document.getElementById(
          "rezultat-tekst"
        ).textContent = `${iznos} ${od} = ${iznos} ${u}`;
      } else {
        document.getElementById("rezultat-tekst").textContent =
          "Valuta nije dostupna";
      }
    } else {
      document.getElementById("rezultat-tekst").textContent =
        "Nema dostupnih podataka";
    }
  } catch (error) {
    document.getElementById("rezultat-tekst").textContent =
      "Greška pri konverziji";
  }
}

function prikaži_trendove() {
  const container = document.getElementById("trendovi-container");
  container.innerHTML = "";

  if (!istorijski_podaci || !istorijski_podaci.trendovi) {
    console.error("Nema trendova u podacima");
    container.innerHTML = "<p>Nema dostupnih trendova</p>";
    return;
  }

  TOP_3_VALUTE.forEach((valuta) => {
    const trend = istorijski_podaci.trendovi[valuta];

    if (!trend) {
      console.warn(`Nema trenda za ${valuta}`);
      return;
    }

    const card = document.createElement("div");
    card.className = "trend-card";

    let strelica = "→";
    let klasa = "trend-stable";

    if (trend.trend === "up") {
      strelica = "↗";
      klasa = "trend-up";
    } else if (trend.trend === "down") {
      strelica = "↘";
      klasa = "trend-down";
    }

    const promena_tekst =
      trend.promena_procenata > 0
        ? `+${trend.promena_procenata}%`
        : `${trend.promena_procenata}%`;

    card.innerHTML = `
            <h3>${valuta}</h3>
            <div class="trend-arrow ${klasa}">${strelica}</div>
            <div class="trend-percent">${promena_tekst}</div>
        `;

    container.appendChild(card);
  });
}

function nacrtaj_grafik(istorija) {
  const canvas = document.getElementById("chart");

  if (!canvas) {
    console.error("Canvas element nije pronađen");
    return;
  }

  const datumi = [];
  const datasets = [];

  const boje = {
    USD: "#3b82f6",
    GBP: "#ef4444",
    CHF: "#10b981",
    JPY: "#f59e0b",
    CNY: "#8b5cf6",
    AUD: "#ec4899",
    CAD: "#06b6d4",
    SEK: "#14b8a6",
    NZD: "#f97316",
    MXN: "#6366f1",
    SGD: "#06b6d4",
    HKD: "#8b5cf6",
    NOK: "#ec4899",
    KRW: "#f97316",
    INR: "#06b6d4",
    BRL: "#8b5cf6",
    RUB: "#ef4444",
    ZAR: "#10b981",
    TRY: "#f59e0b",
    CZK: "#3b82f6",
  };

  istorija.forEach((dan) => {
    if (dan.datum) {
      datumi.push(dan.datum);
    }
  });

  VALUTE_ZA_GRAFIK.forEach((valuta) => {
    const vrednosti = istorija.map((dan) => dan[valuta] || null);

    datasets.push({
      label: valuta,
      data: vrednosti,
      borderColor: boje[valuta] || "#999",
      backgroundColor: `${boje[valuta] || "#999"}15`,
      borderWidth: 3,
      tension: 0.4,
      fill: false,
      pointRadius: 3,
      pointHoverRadius: 6,
    });
  });

  const ctx = canvas.getContext("2d");

  if (window.chart_instance) {
    window.chart_instance.destroy();
  }

  window.chart_instance = new Chart(ctx, {
    type: "line",
    data: {
      labels: datumi,
      datasets: datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            padding: 15,
            font: {
              size: 11,
            },
            usePointStyle: true,
          },
        },
        title: {
          display: true,
          text: "Vrijednosti valuta - Posljednjih 30 dana",
          font: {
            size: 14,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          title: {
            display: true,
            text: "Vrijednost (EUR)",
          },
        },
        x: {
          title: {
            display: true,
            text: "Datum",
          },
        },
      },
    },
  });
}

// Export za portfolio.js
window.istorijski_podaci = istorijski_podaci;
