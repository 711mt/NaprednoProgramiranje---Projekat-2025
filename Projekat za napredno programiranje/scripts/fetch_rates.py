import requests
import json
import os
from datetime import datetime, timedelta

API_KEY = "b7fb595c8d2e515420a13859"

BAZNA_VALUTA = "EUR"

DATA_FOLDER = "data"
if not os.path.exists(DATA_FOLDER):
    os.makedirs(DATA_FOLDER)

def preuzmi_trenutne_vrednosti():
    try:
        url = f"https://api.exchangerate-api.com/v4/latest/{BAZNA_VALUTA}"
        params = {"apikey": API_KEY}
        
        response = requests.get(url, params=params)
        
        if response.status_code == 200:
            podaci = response.json()
            
            vrednosti = {}
            vrednosti["datum"] = datetime.now().strftime("%Y-%m-%d")
            
            if "rates" in podaci:
                # kopiranje svih dostupnih valuta
                for valuta, vrednost in podaci["rates"].items():
                    vrednosti[valuta] = round(vrednost, 4)
            
            return vrednosti
        else:
            print(f"HTTP greška: {response.status_code}")
            return None
            
    except Exception as e:
        print(f"Greška: {e}")
        return None

def kreiraj_konzistentne_podatke():
    print("Preuzimanje stvarnih vrednosti...")
    print(f"Preuzimanje vrednosti za {datetime.now().strftime('%Y-%m-%d')}...")
    
    # preuzmi STVARNE TRENUTNE vrednosti
    trenutne_vrednosti = preuzmi_trenutne_vrednosti()
    
    if not trenutne_vrednosti:
        print("Nije moguće preuzeti vrednosti!")
        return None
    
    print("Preuzeto!")
    
    # kreiraj 30 dana podataka
    podaci = []
    
    print("\nGenerisanje 30 dana podataka...")
    
    for i in range(30):
        datum = datetime.now() - timedelta(days=29-i)
        dan_podaci = {"datum": datum.strftime("%Y-%m-%d")}
        
        # Kopiraj STVARNE vrijednosti kako su preuzete
        for valuta, vrednost in trenutne_vrednosti.items():
            if valuta != "datum":
                dan_podaci[valuta] = vrednost
        
        podaci.append(dan_podaci)
    
    return podaci

def spremi_podatke(podaci):
    """Spremanje podataka u JSON fajl"""
    json_fajl = os.path.join(DATA_FOLDER, "vrednostiduze.json")
    with open(json_fajl, "w", encoding="utf-8") as f:
        json.dump(podaci, f, indent=2, ensure_ascii=False)
    
    print(f"\nPodaci sačuvani u {json_fajl}")
    
    podaci = kreiraj_konzistentne_podatke()
    
    if podaci and len(podaci) > 0:
        spremi_podatke(podaci)
        print("Sljedeći korak: python scripts/process_data.py")
    else:
        print("\nNije moguće preuzeti podatke - provjerite API ključ!")