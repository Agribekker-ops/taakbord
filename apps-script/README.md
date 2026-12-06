# Agri Bekker Taakbord en Winkel: waar alles is

Hierdie repo is die enigste ware bron van die kode vir albei apps. Lees dit eerste voordat jy enigiets aan die taakbord of die winkel verander.

## Die twee apps

| | Taakbord | Winkel |
|---|---|---|
| Skerm (GitHub Pages) | https://agribekker-ops.github.io/taakbord/ | Toonbank: https://agribekker-ops.github.io/winkel/toonbank/ · Back office: https://agribekker-ops.github.io/winkel/backoffice/ |
| Lêers | Hierdie repo: `index.html`, `sw.js`, `config.js`, `manifest.json` | Aparte repo **Agribekker-ops/winkel**: `toonbank/`, `backoffice/` (die ou `taakbord/winkel/` stuur net deur) |
| Google Sheet | "Agri Bekker Taakbord" `1ZZEZan324-bYMvf-8-5a2IB4lvH_Cg3G4XpzCVgztBQ` | "Agri Bekker Winkel" `1oH5HVVN1H7K9tDCEIHBy5WVeuvtmQmUuuo76YwKG29w` |
| Apps Script (gebind aan die Sheet) | `apps-script/taakbord/Code.gs` | `apps-script/winkel/Code.gs` |
| Web app-URL | `.../AKfycbyFc_2Af9BRA0y9itf4SVnZj2awGXZR5vNaONwdyri8pGrcCz7hRA-VHDBM4K9IooUXXg/exec` (in `config.js`) | `.../AKfycbx7TpdfYwHO4ZdS74NO42fFxpalX6pDTz4KHGcsHAx5z4SLSqfCxeePRbYrkIICHFyt/exec` (in die winkel-repo se `toonbank/config.js` en `backoffice/config.js`) |

Albei Sheets en scripts behoort aan ajsbekker@gmail.com. Die app stuur POST met JSON, met Content-Type text/plain.

## Hoe die twee met mekaar praat

Die winkel-script maak die taakbord se Sheet oop met `SpreadsheetApp.openById`. Die taakbord-script hoef niks van die winkel te weet nie.

- **Rekeningverkoop en regstelling:** die winkel skryf 'n reël (datum, werker_id, bedrag, items) in die taakbord se **Winkel**-tab. `werker_id` kom uit die winkel se Rekeninge-tab (`taakbord_id`).
- **Afsluiting:** die winkel skryf (werker_id of `almal`, tot_datum) in die taakbord se **WinkelAfsluit**-tab. Die taakbord wys dan "Winkel sedert [datum]".
- **Voorskot:** 'n werker vra op die taakbord (`Boodskappe`, soort `vra`, tipe "Geld / voorskot"). Jaco sê Ja en kan die bedrag verander; dit word in die kolom `goedgekeur` gestoor. Elke 5 minute (trigger `voorskotteInvoer`) en by elke tablet-sinkronisering lees die winkel dit in. Die voorskot gaan dan op die werker se rekening en wag op die tablet onder "Voorskotte om uit te betaal".
- **Take van Claude (invoer):** Claude skryf take as `take-*.json` in die Drive-gids "Taakbord invoer" (`1IcoswPMP-7Ojpp2rg2STHWStkSxDiDkf`). Die taakbord-script se trigger `invoer` (elke 15 min; aangeskakel met `skakelInvoerAan`) sit dit in die Take-tab en hernoem die lêer na `KLAAR …` of `FOUT …` (rede in die beskrywing). Formaat: `{"take":[{"datum":"JJJJ-MM-DD","werker":"id, naam of almal","ikoon":"draad","wat":"…","plek":"…","dringend":false}]}`.
- **Veiligheid in die taakbord-script:** 5 verkeerde PINs sluit daardie persoon 15 minute uit; `media` gee net lêers uit die gids "Taakbord media".
- **Dagbord en winkel-bord:** in die taakbord-app. Admin en bestuur kry 'n **Dagbord**-knoppie: tik 'n taak, tik dan 'n werker om dit te skuif (aksie `skuif`), of ◀ ▶ vir 'n ander dag. Die **winkel-bord** is 'n Werkers-ry met rol `bord` (gemaak met `maakBord()`, wat die skakel in die log wys). Dit woon in sy eie repo **Agribekker-ops/bord** (https://agribekker-ops.github.io/bord/), gebou uit hierdie index.html met `python3 tools/maak-bord.py ../bord` (eie ikoon, eie localStorage `bd-…`, eie cache `bord-vN`), sodat dit nie die admin-aanmelding oorneem nie. Verander jy `index.html` of `sw.js`, draai die skrip en push albei repos. Die bord teken in met `?k=sleutel`, sien net vandag se take van almal (geen boodskappe, geld of notas nie), mag niks verander nie, en werk elke minuut self by.
- **Speletjie (sterre, vuurtjies, kentekens, dam):** net Jaco (admin) gee 1 tot 3 sterre op 'n "Iets goeds gedoen" (aksie `ster`; kolomme `sterre` en `ster_om` in Boodskappe). 1 ster = 1 krediet; die randwaarde (Admin › Sterre en dam, of die **Instellings**-tab) (`krediet_rand`, 0 = nog nie besluit nie) saam met `span_beloning`. Vuurtjie = dae op 'n ry met al die take klaar; kentekens na 10/25/50 klaar take per soort. Die span se dam = die week se %. **Geen rangorde nie**: die bord is alfabeties. Krediete raak **nooit** die Winkel-tab of winkeltotale nie (getoets). Die bord en Heidi sien geen rand nie.
- **Maandverslag:** Admin › Maandverslag: kies werker en maand, Druk = een A4-bladsy (aksie `maandverslag`, net admin).
- **Peter Pan Kontant Kitty:** dit leef net in die winkel (Kitty-tab). Saldo = ingesit − uitgawes + kleingeld terug − voorskotte uitbetaal.

## Veranderinge uitrol

1. **Apps Script:** Jaco plak die hele `Code.gs` in die regte script en kies **Deploy › Manage deployments › potlood › Version: New version › Deploy**. Die URL bly dan dieselfde. Claude kan nie by script.google.com nie.
2. **Skerms:** commit en push na `main`; GitHub Pages werk dit self by.
3. Winkel-skerm: wysig in die winkel-repo net `toonbank/index.html` en draai dan `python3 tools/maak-backoffice.py`.
4. Verander jy 'n `sw.js`, verhoog dan die cache-naam (`taakbord-vN`, `winkel-toonbank-vN`, `winkel-backoffice-vN`). Elke sw maak net sy eie caches skoon.
5. Hou die apps se adresse langs mekaar, nie binne mekaar nie, anders neem die een app die ander se skakels oor en kan dit nie as 'n eie ikoon geïnstalleer word nie.
6. **Toets eers:** `node apps-script/toets/backend_test.js` draai albei Code.gs-lêers teen 'n nagemaakte Sheet.

## Rugsteun ná elke groot verandering

Jaco wil ná elke groot verandering 'n nuwe rugsteun hê. Doen dit sonder om te vra, sodra die verandering gepush is:

1. Haal die nuutste van al drie repos (taakbord, bord, winkel) en pak elkeen met `git archive` in een zip: `Agri Bekker apps rugsteun JJJJ-MM-DD.zip` (gidse `taakbord/`, `bord/`, `winkel/`, plus `WEERGAWES.txt` met elke repo se commit).
2. Laai die zip met Google Drive `create_file` (contentMimeType `application/zip`, disableConversionToGoogleType `true`) op na die Drive-gids **"Agri Bekker apps rugsteun"** (`1KyrIR5LYBqJu-ieP5M624LQ5STlnmJqq`). Vee ou zips nie uit nie.
3. Waar jy kan push, maak ook 'n branch `rugsteun-JJJJ-MM-DD` op die nuwe weergawe (tags word deur die proxy geweier).
4. Sê vir Jaco in een reël dat die rugsteun gemaak is.

## Reëls

- Die taakbord se bestaande aksies moet altyd onveranderd bly werk.
- Nuwe kolomme kom altyd agteraan. `opstel` in die winkel voeg ontbrekende kolomme self by en dupliseer niks as dit weer gedraai word nie.
- Geen PINs, wagwoorde of tokens in hierdie repo nie, want dit is publiek. Die PINs staan net in die Sheets (Kassiere-tab en Werkers-tab).
- Alles vir Jaco is in Afrikaans. Gebruik die Engelse woorde "chat" en "tab".
