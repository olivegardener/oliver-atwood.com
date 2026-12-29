---
title: The Refugia Project
section: research
order: 1
years: 2024 – present
place: Global
role: Project management, modeling pipeline and web map
deck: Global mapping of long-term human habitability under five climate pathways, from today to 2300.
team: "Research leads: Matthijs Bouw, Richard Weller, Julian Bolleter. Graduate research assistants: Wei Jing Ang, Harisa Martinos"
strip: ../../assets/projects/refugia/strip.jpg
# On hover the card plays the habitability index under SSP5-8.5 through the web
# map's four time steps, ending on the strip (2300).
stripFrames:
  - src: ../../assets/projects/refugia/strip-current.jpg
    label: Today
  - src: ../../assets/projects/refugia/strip-2100.jpg
    label: "2100 · SSP5"
  - src: ../../assets/projects/refugia/strip-2200.jpg
    label: "2200 · SSP5"
  - src: ../../assets/projects/refugia/strip.jpg
    label: "2300 · SSP5"
stripStepMs: 850
stripHoldMs: 1800
lead: [map-human-risk-2300-ssp585]
figures:
  - id: map-habitability-2300-ssp585
    src: ../../assets/projects/refugia/map-habitability-2300-ssp585.jpg
    alt: >-
      The Refugia Project web map showing the habitability index for 2300 under
      SSP5 in an interrupted Goode projection, with large red areas across
      South America, Africa, South Asia and Australia, beside panels for
      dataset, epoch, future pathway and legend.
    span: full
    light: true
  - id: map-habitability-current
    src: ../../assets/projects/refugia/map-habitability-current.jpg
    alt: >-
      World map of the current habitability index, mostly green with red over
      the Sahara, the Arabian Peninsula and the Greenland coast.
    span: wide
    light: true
  - id: map-human-risk-2300-ssp585
    src: ../../assets/projects/refugia/map-human-risk-2300-ssp585.jpg
    alt: >-
      World map of human risk for 2300 under SSP5 in pale yellow to deep
      orange, darkest over India, eastern China, West Africa and the
      southeastern United States.
    span: half
    light: true
  - id: map-overlays-2300-ssp585
    src: ../../assets/projects/refugia/map-overlays-2300-ssp585.jpg
    alt: >-
      Zoomed view of the 2300 SSP5 habitability map over Europe, Africa and
      Asia with curved black migration paths, green tipping-point markers and
      a legend for the annotation layers.
    span: wide
    light: true
  - id: methodology-wetbulb-2300
    src: ../../assets/projects/refugia/methodology-wetbulb-2300.jpg
    alt: >-
      Two world maps from the methodology page at the 2300 step of their
      timelines: annual maximum wet-bulb temperature in shades of red, and the
      resulting wet-bulb suitability score from green to red.
    span: wide
    light: true
links:
  - label: The Refugia Project web map
    url: https://the-refugia-project.pages.dev
---

The Refugia Project maps where the planet is likely to stay habitable for people as the climate changes, today and in 2100, 2200 and 2300, under five Shared Socioeconomic Pathways. Its public web map adds layers for biodiversity risk and human risk, which weights lost habitability by population.

A Python pipeline draws on CMIP6, ERA5, ETOPO 2022 topography, WRI Aqueduct water and flood data, IPCC AR6 sea-level projections, WorldPop and Natural History Museum biodiversity intactness. Seven factors (slope, soil, water stress, wet-bulb temperature, cold, drought and flooding) are scored from 0 to 1 against published limits such as the 35 °C wet-bulb survivability threshold. The composite, their geometric mean, is zero wherever any factor crosses its limit. Wet-bulb values are averaged over 20-year windows of a multi-model ensemble, and pathways other than SSP5-8.5 are emulated by matching global warming levels.

Maps are drawn at 30 km resolution in a Goode Homolosine projection, with a methodology page for each factor.
