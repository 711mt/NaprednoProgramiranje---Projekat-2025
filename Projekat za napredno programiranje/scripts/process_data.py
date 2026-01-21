import json
import os
from datetime import datetime, timedelta

DATA_FOLDER = "data"
INPUT_FILE = os.path.join(DATA_FOLDER, "vrednostiduze.json")
OUTPUT_FILE = os.path.join(DATA_FOLDER, "processed_data.json")

def ucitaj_sirove_podatke():
    try:
        with open(INPUT_FILE, "r", encoding="utf-8") as f:
            podaci = json.load(f)
        print(f"Učitano {len(podaci)} dana podataka")
        return podaci
    except FileNotFoundError:
        print(f"Greška: Fajl {INPUT_FILE} nije pronađen!")
        return None

def izracunaj_trendove(podaci):
    if len(podaci) < 2:
        print("Nedovoljno podataka za računanje trendova")
        return {}
    
    trendovi = {}
    
    prvi_dan = podaci[0]
    poslednji_dan = podaci[-1]
    
    for valuta in poslednji_dan:
        if valuta == "datum":
            continue
        
        if valuta in prvi_dan and valuta in poslednji_dan:
            stara_vrednost = prvi_dan[valuta]
            nova_vrednost = poslednji_dan[valuta]
            
            # provjerava da li su vrijednosti validne
            if stara_vrednost == 0:
                continue
            
            # racunanje promjene u procentima
            promena = ((nova_vrednost - stara_vrednost) / stara_vrednost) * 100
            
            # ovdje ćemo videti kakav je trend, je li vrijednost oslabila itd...
            if promena > 0.05:
                trend = "up"  # up
            elif promena < -0.05:
                trend = "down"  # slabi
            else:
                trend = "stable"  # normalna
            
            trendovi[valuta] = {
                "promena_procenata": round(promena, 2),
                "trend": trend,
                "stara_vrednost": round(stara_vrednost, 4),
                "nova_vrednost": round(nova_vrednost, 4)
            }
    
    return trendovi

def procesui_podatke(podaci):
    """Obrada i čišćenje podataka"""
    print("🔄 Obrada podataka...")
    
    podaci_za_obradu = []
    
    for dan in podaci:
        dan_obrada = {}
        
        # ovdje uzimamo datum
        if "datum" in dan:
            dan_obrada["datum"] = dan["datum"]
        else:
            continue
        
        # preuzimanje vrijednosti za svaku valutu
        for valuta in dan:
            if valuta != "datum":
                try:
                    # ovde se provjerava da li je vrijednost validna
                    vrednost = float(dan[valuta])
                    dan_obrada[valuta] = round(vrednost, 4)
                except (ValueError, TypeError):
                    print(f"Greška u vrednosti za {valuta} na {dan['datum']}")
                    continue
        
        podaci_za_obradu.append(dan_obrada)
    return podaci_za_obradu

def spremi_procesovane_podatke(podaci, trendovi):
    """Spremi obrađene podatke u JSON fajl"""
    finalni_podaci = {
        "istorija": podaci,
        "trendovi": trendovi,
        "datum_ažuriranja": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "ukupno_dana": len(podaci)
    }
    
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(finalni_podaci, f, indent=2, ensure_ascii=False)
    
    print(f"Podaci sačuvani u {OUTPUT_FILE}")

    # učitavanje podataka
    podaci = ucitaj_sirove_podatke()
    
    if podaci:
        # procesuiranje
        obrađeni_podaci = procesui_podatke(podaci)
        
        # ovde se računaju trendovi
        trendovi = izracunaj_trendove(obrađeni_podaci)
        spremi_procesovane_podatke(obrađeni_podaci, trendovi)
        