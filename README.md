# Obrázková karta s odznaky

Vlastní karta pro Home Assistant: nahrajte si libovolnou fotku (bazén, zahradu, půdorys domu) a rozmístěte na ni odznaky s hodnotami a tlačítky. Vše se nastavuje ve vizuálním editoru, YAML není potřeba.

![Náhled karty](https://raw.githubusercontent.com/GeroComp/obrazkova-karta/main/preview.png)

*Náhled s ukázkovými hodnotami.*

## Funkce

- Libovolný počet odznaků: kulatý odznak, štítek s hodnotou, tlačítko s ikonou, animované čerpadlo.
- Umístění přetažením v editoru, nastavitelná velikost a barvy (i pro vypnutý stav).
- Vlastní název se zalamováním, velikostí, barvou a volitelným pozadím.
- Klepnutím přepnete spínač nebo světlo, u ostatních entit se otevře detail.
- Karta se škáluje jako celek, takže se prvky na různých displejích nerozjíždějí.
- Animace čerpadla se zastaví, když karta není vidět, a respektuje omezení pohybu.
- Nepotřebuje `card-mod` ani jiné doplňky.

## Instalace přes Marketplace / HACS

Od Home Assistant 2026.11 je HACS součástí systému jako **Marketplace**; ve starších verzích použijte [HACS](https://hacs.xyz).

1. Otevřete **Marketplace** (HACS) → **⋮** → **Vlastní repozitáře**.
2. Vložte `https://github.com/GeroComp/obrazkova-karta`, typ **Dashboard**.
3. Vyhledejte **Obrázková karta s odznaky** a stáhněte ji.
4. Obnovte prohlížeč (Ctrl+F5) a přidejte kartu na dashboard.

## Ruční instalace

1. Zkopírujte `dist/obrazkova-karta.js` do `/config/www/`.
2. V **Nastavení → Ovládací panely → ⋮ → Zdroje** přidejte `/local/obrazkova-karta.js` jako **modul JavaScript**.
3. Obnovte stránku (Ctrl+F5).

## Obrázek

Soubor uložte do `/config/www/` a do karty zadejte `/local/nazev.jpg`. Nejlépe se hodí fotka na šířku, 1000–2000 px.

## Příklad

```yaml
type: custom:obrazkova-karta
image: /local/bazen.jpg
aspect_ratio: 39%
badges:
  - entity: sensor.teplota_vody
    name: Teplota bazénu
    x: 7
    y: 29
  - entity: switch.filtrace
    style: cerpadlo
    name: Filtrace
    x: 87
    y: 80
    name_position: nad
```

## Nastavení

| Volba | Popis | Výchozí |
|---|---|---|
| `image` | cesta k obrázku | |
| `aspect_ratio` | výška v % šířky; prázdné = podle obrázku | prázdné |

Každý odznak v seznamu `badges`:

| Volba | Popis | Výchozí |
|---|---|---|
| `entity` | entita | |
| `style` | `kolecko`, `box`, `ikona`, `cerpadlo` | `kolecko` |
| `x`, `y` | umístění v % | `50` |
| `size` | velikost v % | `100` |
| `color` | barva prstence `[R, G, B]` | oranžová |
| `color_off` | barva ve vypnutém stavu | čerpadlo oranžová, ostatní šedá |
| `icon` | ikona pro `style: ikona` | ikona entity |
| `name` | vlastní název | |
| `name_position` | `pod`, `nad` | `pod` |
| `name_width` | šířka pro zalomení názvu (% karty) | `12` |
| `text_size` | velikost názvu v % | `100` |
| `text_color` | barva názvu | bílá |
| `text_background` | pozadí názvu | `true` |
| `tap_action` | `auto`, `toggle`, `more-info`, `none` | `auto` |
| `animation` | animace čerpadla | `true` |

## English

A Home Assistant dashboard card that places configurable badges (sensor values, toggle buttons, an animated pump) on your own picture, with a visual editor. The editor is currently in Czech.

## Licence

Apache 2.0
