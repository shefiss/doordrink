# Do or Drink • 18+

## Hraní na jedné Wi-Fi

1. Na počítač nainstaluj Node.js 24. Rozbal celý ZIP.
2. Ve Windows spusť Spustit.cmd. Na macOS nebo Linuxu otevři terminál ve složce hry a spusť `node local.js`.
3. Okno nech otevřené. Pokud se Windows zeptá, povol přístup pro soukromou síť.
4. Na všech mobilech na stejné Wi-Fi otevři vypsanou adresu počítače, například http://192.168.1.25:8080. Adresa 127.0.0.1 funguje jen na počítači. Při potížích ověř, že Wi-Fi umožňuje komunikaci zařízení mezi sebou.
5. Hráč vytvoří místnost, ostatní zadají kód a každý svou přezdívku. Zakladatel spustí hru.

Přejetí doprava vyřadí kartu, doleva ji vrátí na konec. Místo gesta lze klepnout na tlačítko. Hráči se střídají podle pořadí připojení. Pod seznamem hráčů lze odejít. Zakladatel může odebrat odpojeného hráče. Obnovení stránky ve stejném prohlížeči zachová identitu. Místnost vyprší po 24 hodinách bez tahu nebo změny hráčů. V místní verzi se po vypnutí serveru hry smažou.

## Úpravy

Karty jsou v cards.json v pořadí stran PDF. Číslo 0 označuje speciální kartu. Čísla 1 až 3 označují modrou, červenou a černou. Při změně počtu uprav také popisky v app.js a index.html. Po úpravě zdrojů spusť nejdřív `node scripts/embed.js`, pak `node local.js`. Server používá vestavěný SQLite. Test ve dvou hráčích spustíš příkazem `node test.js`. Samotné otevření index.html nespustí server.
