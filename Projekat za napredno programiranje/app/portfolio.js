let portfolioChart = null;

// Učitavanje portfolija iz LocalStorage
function ucitajPortfolio() {
  const saved = localStorage.getItem("portfolio");
  return saved ? JSON.parse(saved) : [];
}

// Čuvanje portfolija u LocalStorage
function sacuvajPortfolio(portfolio) {
  localStorage.setItem("portfolio", JSON.stringify(portfolio));
}

// Dodavanje valute u portfolio
function dodajUPortfolio() {
  const valuta = document.getElementById("portfolio-currency").value;
  const iznos = parseFloat(document.getElementById("portfolio-amount").value);

  if (!iznos || iznos <= 0) {
    alert("Unesite validan iznos!");
    return;
  }

  const portfolio = ucitajPortfolio();

  // Provjera da li već postoji ista valuta
  const postojeci = portfolio.find((item) => item.valuta === valuta);
  if (postojeci) {
    postojeci.iznos += iznos;
  } else {
    portfolio.push({
      valuta: valuta,
      iznos: iznos,
      datumDodavanja: new Date().toISOString(),
    });
  }
  sacuvajPortfolio(portfolio);

  // Resetovanje forme
  document.getElementById("portfolio-amount").value = "";

  // Ažuriranje prikaza
  prikaziPortfolio();

  // Animacija
  const tbody = document.getElementById("portfolio-tbody");
  tbody.lastElementChild?.classList.add("slide-in");
}

// Uklanjanje iz portfolija
function ukloniIzPortfolija(valuta) {
  if (
    !confirm(`Da li ste sigurni da želite ukloniti ${valuta} iz portfolija?`)
  ) {
    return;
  }
  let portfolio = ucitajPortfolio();
  portfolio = portfolio.filter((item) => item.valuta !== valuta);
  sacuvajPortfolio(portfolio);
  prikaziPortfolio();
}

// Prikaz portfolija
function prikaziPortfolio() {
  const portfolio = ucitajPortfolio();
  const tbody = document.getElementById("portfolio-tbody");

  if (portfolio.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="4" style="text-align:center; color:#999;">Portfolio je prazan. Dodajte valutu da započnete.</td></tr>';
    document.getElementById("total-value").textContent = "0.00 EUR";
    return;
  }

  tbody.innerHTML = "";
  let ukupnaVrijednost = 0;

  portfolio.forEach((item) => {
    const vrijednostUEur = izracunajVrijednostUEur(item.valuta, item.iznos);
    ukupnaVrijednost += vrijednostUEur;

    const row = document.createElement("tr");
    row.innerHTML = `
            <td><strong>${item.valuta}</strong></td>
            <td>${item.iznos.toFixed(2)}</td>
            <td>${vrijednostUEur.toFixed(2)} EUR</td>
            <td>
                <button class="btn-remove" onclick="ukloniIzPortfolija('${
                  item.valuta
                }')">
                    🗑️ Ukloni
                </button>
            </td>
        `;
    tbody.appendChild(row);
  });

  document.getElementById("total-value").textContent =
    ukupnaVrijednost.toFixed(2) + " EUR";

  // Crtanje grafika portfolia
  nacrtajPortfolioGrafik();
}

// Izračunavanje vrijednosti u EUR
function izracunajVrijednostUEur(valuta, iznos) {
  const podaci = window.istorijski_podaci || istorijski_podaci;

  if (!podaci || !podaci.istorija) return 0;

  const poslednji_dan = podaci.istorija[podaci.istorija.length - 1];

  if (valuta === "EUR") {
    return iznos;
  }
  if (poslednji_dan[valuta]) {
    return iznos / poslednji_dan[valuta];
  }

  return 0;
}

// Crtanje grafikona portfolija kroz vrijeme
function nacrtajPortfolioGrafik() {
  const podaci = window.istorijski_podaci || istorijski_podaci;

  if (!podaci || !podaci.istorija) return;

  const portfolio = ucitajPortfolio();
  if (portfolio.length === 0) return;

  const canvas = document.getElementById("portfolioChart");
  const ctx = canvas.getContext("2d");

  // Uništavanje starog grafika
  if (portfolioChart) {
    portfolioChart.destroy();
  }

  // Priprema podataka
  const datumi = podaci.istorija.map((dan) => dan.datum);

  const vrijednostiPoVremenu = podaci.istorija.map((dan) => {
    let ukupno = 0;
    portfolio.forEach((item) => {
      if (item.valuta === "EUR") {
        ukupno += item.iznos;
      } else {
        const kurs = dan[item.valuta];
        if (kurs) {
          ukupno += item.iznos / kurs;
        }
      }
    });
    return ukupno;
  });

  portfolioChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: datumi,
      datasets: [
        {
          label: "Ukupna vrijednost portfolija (EUR)",
          data: vrijednostiPoVremenu,
          borderColor: "#667eea",
          backgroundColor: "rgba(102, 126, 234, 0.1)",
          borderWidth: 3,
          tension: 0.4,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          position: "bottom",
        },
        tooltip: {
          backgroundColor: "rgba(0,0,0,0.8)",
          callbacks: {
            label: function (context) {
              return "Vrijednost: " + context.parsed.y.toFixed(2) + " EUR";
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          title: {
            display: true,
            text: "Vrijednost (EUR)",
            font: { weight: "bold" },
          },
        },
        x: {
          title: {
            display: true,
            text: "Datum",
            font: { weight: "bold" },
          },
        },
      },
    },
  });
}

// Inicijalizacija pri učitavanju
document.addEventListener("DOMContentLoaded", function () {
  // Čekanje da se podaci učitaju
  setTimeout(() => {
    prikaziPortfolio();

    // Popunjavanje dropdown sa svim dostupnim valutama
    const podaci = window.istorijski_podaci || istorijski_podaci;

    if (podaci && podaci.istorija && podaci.istorija.length > 0) {
      const poslednji_dan = podaci.istorija[podaci.istorija.length - 1];
      const valute = Object.keys(poslednji_dan)
        .filter((v) => v !== "datum")
        .sort();

      const select = document.getElementById("portfolio-currency");
      select.innerHTML = "";

      // Dodavanje EUR prvo
      const eurOption = document.createElement("option");
      eurOption.value = "EUR";
      eurOption.textContent = "EUR";
      select.appendChild(eurOption);

      valute.forEach((valuta) => {
        if (valuta !== "EUR") {
          const option = document.createElement("option");
          option.value = valuta;
          option.textContent = valuta;
          select.appendChild(option);
        }
      });
    }
  }, 1000);
});

// Exportovanje funkcija
window.dodajUPortfolio = dodajUPortfolio;
window.ukloniIzPortfolija = ukloniIzPortfolija;
