# Responsivitet og breakpoints

- Tænk responsivt fra starten. Brug som udgangspunkt en mobil-først-tilgang med grundværdier først og responsive ændringer ved de relevante breakpoints.
- Undersøg og genbrug projektets eksisterende breakpoints. Opfind ikke nye breakpoint-værdier, og ændr ikke den eksisterende konfiguration uden et konkret behov.
- Hvis projektet bruger Bootstrap Sass, skal Bootstraps breakpoint-mixins, fx `media-breakpoint-up()`, foretrækkes frem for egne faste media query-værdier.
- Når et nyt projekt skal konfigureres med Bootstrap Sass, og der ikke allerede findes en anden aftalt breakpoint-standard, skal følgende breakpoint-kort bruges:

  ```scss
  $grid-breakpoints: (
      xs: 0,
      sm: 576px,
      md: 768px,
      lg: 992px,
      xl: 1200px,
      xxl: 1400px,
      xxxl: 1950px,
  );
  ```

- Behold navnene og værdierne, inklusive det ekstra `xxxl`-breakpoint, når denne standard anvendes.
- Vær opmærksom på, at et breakpoint i `$grid-breakpoints` ikke nødvendigvis betyder, at alle Bootstrap grid- og utility-klasser bliver genereret for det. Kontrollér Sass-konfigurationen og det kompilerede output, når det er relevant.
- Undgå tomme, overlappende eller unødvendige breakpoint-blokke. Ændr kun de egenskaber, der faktisk skal være anderledes på den pågældende skærmstørrelse.
