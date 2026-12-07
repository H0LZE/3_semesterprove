# CSS og SCSS

- Følg projektets eksisterende opdeling af stylesheets. Opret ikke nye CSS- eller SCSS-filer uden et konkret behov.
- Brug fire mellemrum til indrykning af indhold i SCSS-blokke, herunder indlejrede selectors, deklarationer og map entries. Behold filens eksisterende indrykning i almindelige CSS-filer, og undgå at omformatere uvedkommende områder.
- Gruppér relaterede egenskaber i samme regel, og behold filens eksisterende opsætning frem for at omformatere større områder.
- Foretræk en direkte og overskuelig struktur med separate klasseregler. Brug kun nesting, mixins, funktioner og ekstra abstraktioner, når de giver en tydelig fordel eller allerede er en naturlig del af projektets mønster.
- Hvis projektet bruger samme SCSS-konvention, så opdel større stylesheets med tydelige sektionsoverskrifter, korte forklarende `//`-kommentarer og separatorlinjer (`//-----`) mellem større afsnit.
- Brug beskrivende klassenavne, der følger projektets eksisterende navngivning. Omdøb ikke eksisterende klasser uden et konkret behov.
- Prioritér eksisterende framework-utilities frem for custom CSS, når frameworket allerede tilbyder en passende løsning. Overskriv ikke framework-styling unødvendigt.
- Hold styling tæt på det relevante emne eller den relevante komponent, så reglerne er lette at finde.
