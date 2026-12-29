---
title: Depave
section: practice
order: 5
years: 2026 – present
place: New York City, Amsterdam, Almere, Fort Lauderdale, Medellín and Bridgeport
role: Core pipeline, imagery classifier and New York City dashboard
deck: A method and web dashboards for finding pavement that could be removed, adapted from DepaveLA.
credit: Produced by One Architecture & Urbanism. Method adapted from DepaveLA and the DepaveNYC pilot.
team: Lorenzo Vianello, Mariya Lupandina, Jun Luu, Richard Pink
strip: ../../assets/projects/depave/strip.jpg
lead:
- nyc-detail
figures:
- id: nyc-citywide
  src: ../../assets/projects/depave/nyc-citywide.jpg
  alt: Map of New York City council districts shaded from pale to dark red by acres of excess pavement,
    with a legend running from 0 to 620 acres.
  span: wide
  caption: Council district figures are area-weighted estimates.
- id: nyc-detail
  src: ../../assets/projects/depave/nyc-detail.jpg
  alt: Street map of the East River waterfront around Long Island City and Greenpoint, with excess pavement
    outlined in red along streets and around blocks.
  span: half
- id: amsterdam
  src: ../../assets/projects/depave/amsterdam.jpg
  alt: Map of Amsterdam districts shaded from pale to dark red by the share of excess pavement, with a
    legend running from 0 to 16 percent.
  span: wide
  caption: Amsterdam. Data and pavement classification by colleagues at ONE.
- id: almere-full
  src: ../../assets/projects/depave/almere-full.jpg
  alt: Dashboard for Almere with a panel of land composition and needs scores on the left and a map of
    the city's districts shaded in red by depaveable land on the right, beside a scenario slider.
  span: wide
  caption: Almere dashboard, led by Lorenzo Vianello.
- id: almere-detail
  src: ../../assets/projects/depave/almere-detail.jpg
  alt: Satellite view of housing blocks in Almere Haven with paved surfaces colored by type and depaveable
    parking and street edges in dark orange.
  span: wide
- id: almere-methodology
  src: ../../assets/projects/depave/almere-methodology.jpg
  alt: Table of the four Almere scenarios on a cream page, with the area of depaveable land each one counts.
  caption: From the Almere methodology page.
  span: third
  light: true
links:
- label: Depave Almere
  url: https://depave-almere.pages.dev/
- label: Almere methodology
  url: https://depave-almere.pages.dev/methodology_detailed
---

Depave, adapted from DepaveLA via the DepaveNYC pilot, finds removable pavement and ranks where removal would help most. The pipeline separates core pavement (travel lanes, sidewalks, formal parking) from the remainder and combines heat, pluvial flooding, tree canopy deficit and pavement burden into a priority score. Where a city has no pavement record, a random forest trained on OpenStreetMap, building footprints and NDVI classifies aerial imagery, and a lidar depression and flow-accumulation layer stands in for a flood model.

MapLibre dashboards cover New York citywide, Amsterdam and sites in New York, Fort Lauderdale, Medellín and Bridgeport. Colleagues at ONE prepared the Amsterdam data and pavement classification. At the most ambitious setting, excess pavement is 4 percent of Amsterdam's land and 7 percent of New York's.

The Almere dashboard, led by Lorenzo Vianello, uses Dutch national data (BGT, CBS, climate-adaptation heat and water-depth maps, RIVM tree map). Its public-space scenario finds 285.5 ha, 2.25 percent of the city's land, or 1,809.3 ha with private yards.
