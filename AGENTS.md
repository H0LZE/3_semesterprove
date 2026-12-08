# Agentinstruktioner

Dette repository indeholder projektets kildekode, assets og tilhørende dokumentation.

## Altid gældende

- Læs denne fil og relevante `AGENTS.md`-filer, før du ændrer noget. Læs kun de guides nedenfor, der er relevante for den aktuelle opgave.
- Undersøg projektets eksisterende struktur og teknologivalg. Bevar den eksisterende opsætning og funktionalitet, og foretag kun de ændringer, opgaven kræver.
- Installer, tilføj, opdater eller fjern aldrig dependencies uden min udtrykkelige tilladelse. Se [dependencies-and-security.md](docs/agent-guides/dependencies-and-security.md).
- Bevar eksisterende og ikke-committet arbejde. Slet eller tilbagerul ikke brugerens filer eller ændringer uden udtrykkelig tilladelse. Se [workflow-and-quality.md](docs/agent-guides/workflow-and-quality.md).
- Kør relevante eksisterende kontroller, når de er tilgængelige, og rapportér præcist, hvad der blev og ikke blev kørt. Se [workflow-and-quality.md](docs/agent-guides/workflow-and-quality.md).
- Indarbejd ikke hemmeligheder, adgangskoder eller API-nøgler i kode, logs eller dokumentation. Se [dependencies-and-security.md](docs/agent-guides/dependencies-and-security.md).

## Beskyttede filer og mapper

Følgende filer og mapper er beskyttede og må aldrig ændres uden min udtrykkelige tilladelse:

- `_bootstrapComponents/`
- `styles.css`
- `styles.css.map`

Det betyder blandt andet:

- Du må ikke redigere, overskrive, slette, omdøbe, flytte eller formatere indholdet i de beskyttede filer og mapper.
- Du må ikke foretage automatiske ændringer i dem som en del af andre opgaver.
- Du må ikke forsøge at omgå disse begrænsninger gennem automatiserede værktøjer eller scripts.

### Regler for styling

- Alle ændringer og tilføjelser til projektets styling skal foretages i `styles.scss`.
- Du må ikke skrive eller tilføje styling direkte i `styles.css` eller andre CSS-filer.
- `styles.css` og `styles.css.map` må ikke redigeres manuelt eller genereres/overskrives som en del af din arbejdsproces.
- Bevar projektets eksisterende SCSS-struktur og styling. Foretag kun de ændringer, der er nødvendige for den aktuelle opgave.

## Detaljerede guides

Læs kun de guides, der passer til opgaven:

- [Generel kodestil og struktur](docs/agent-guides/code-style.md)
- [HTML](docs/agent-guides/html.md)
- [CSS og SCSS](docs/agent-guides/css-scss.md)
- [Responsivitet og breakpoints](docs/agent-guides/responsive-design.md)
- [JavaScript og øvrige teknologier](docs/agent-guides/javascript-and-other-technologies.md)
- [Dependencies og sikkerhed](docs/agent-guides/dependencies-and-security.md)
- [Arbejdsgang og kvalitetssikring](docs/agent-guides/workflow-and-quality.md)
- [Kommunikation](docs/agent-guides/communication.md)