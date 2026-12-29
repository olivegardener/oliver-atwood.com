---
title: Hotspot Stoplight
section: research
order: 2
years: 2022 – present
place: San José, Costa Rica; Honiara, Lilongwe and Morondava
role: Analysis and development
deck: Geospatial analysis of climate risk, biodiversity loss, and urban expansion.
# Two teams: the San José work and the 2022 mapping of Honiara, Lilongwe
# and Morondava.
team: >-
  San José: Matthijs Bouw, Richard Weller, Andrew Rudd, Tina Pastore,
  Nissim Lebovits, Tristan Grupp, Jinze Wang, Emily Branch, Justin Reed.
  Honiara, Lilongwe and Morondava (2022): Ce Mo, Matthijs Bouw, Andrew
  Rudd, Richard Weller
strip: ../../assets/projects/hotspot-stoplight/strip.jpg
# The card alternates between three maps of the San José metropolitan area
# (pages 41 to 43 of the 2025 project presentation), starting from the strip.
stripFrames:
  - src: ../../assets/projects/hotspot-stoplight/strip.jpg
    label: Stoplight
  - src: ../../assets/projects/hotspot-stoplight/strip-hybrid.jpg
    label: Hybrid risk
  - src: ../../assets/projects/hotspot-stoplight/strip-clusters.jpg
    label: Clusters
stripStepMs: 1300
lead: [suitability-index]
figures:
  - id: map-san-jose
    src: ../../assets/projects/hotspot-stoplight/map-san-jose.jpg
    alt: >-
      Satellite map of the San José region with overlays for biodiversity
      intactness in green, population density in white, climate impact risk in
      purple, biodiversity loss risk in red, and protected area outlines, with
      a legend panel on the right.
    span: full
  - id: suitability-index
    src: ../../assets/projects/hotspot-stoplight/suitability-index.jpg
    alt: Circular crop of the urban suitability index raster, graded from green through yellow to red.
    span: third
    light: true
  # The 2022 three-city mapping (formerly Hotspot Cities Mapping), in the
  # order the text describes it, before the 2024 rebuild figures.
  - id: ecosystem-diagram
    src: ../../assets/projects/hotspot-stoplight/ecosystem-diagram.jpg
    alt: >-
      Diagram of three circles, Biodiversity in green, Climate Risk in blue and
      Urbanization in grey, arranged around a black central circle labelled
      Ecosystem Services EbA, joined by arrows marked with plus and minus signs.
    caption: "From the 2022 three-city mapping."
    span: third
    light: true
  - id: map-global
    src: ../../assets/projects/hotspot-stoplight/map-global.jpg
    alt: >-
      World map in an interrupted projection, shaded from orange-red in the
      far north to cream, with yellow and dark green patches scattered across the
      continents.
    caption: "From the 2022 three-city mapping."
    span: wide
  - id: map-honiara
    src: ../../assets/projects/hotspot-stoplight/map-honiara.jpg
    alt: >-
      Map of the coast and hinterland of Honiara with red overlays for conflict
      between biodiversity and climate or urban growth, purple overlays along rivers for
      conflict between urban areas and climate, and green for biodiversity
      index, with a legend panel at the lower left.
    caption: "Honiara, 2022."
    span: wide
  - id: map-honiara-region
    src: ../../assets/projects/hotspot-stoplight/map-honiara-region.jpg
    alt: >-
      Regional map of Guadalcanal in grey-green with red conflict zones, hatched
      tree loss, dashed arrows for flows of goods arriving at Honiara, annotations, and a legend
      panel on the right.
    caption: "Guadalcanal and Honiara, 2022."
    span: half
  - id: map-city-recommendations
    src: ../../assets/projects/hotspot-stoplight/map-city-recommendations.jpg
    alt: >-
      Urban-scale map of a river delta and coast at Honiara with green and blue
      infrastructure overlays and white callout boxes listing recommendations.
    caption: "Green infrastructure recommendations for Honiara, 2022."
    span: half
  - id: map-city-green-infrastructure
    src: ../../assets/projects/hotspot-stoplight/map-city-green-infrastructure.jpg
    alt: >-
      Black and white urban plan of Honiara's port area with a blue river corridor,
      green coastal lines, callout boxes and a legend panel at the lower left.
    caption: "Honiara, 2022."
    span: half
    light: true
  - id: stoplight-2050
    src: ../../assets/projects/hotspot-stoplight/stoplight-2050.jpg
    alt: >-
      Raster map of the San José metropolitan area for 2050 shaded from red for
      low to green for high stoplight values, with the urban core in green and
      a color bar on the right.
    span: wide
    light: true
  - id: climate-risk-diagram
    src: ../../assets/projects/hotspot-stoplight/climate-risk-diagram.jpg
    alt: >-
      Diagram in which population, gridded GDP and human development index
      combine into population vulnerability, flood and heat hazard combine into
      a climate hazard index, and the two multiply into a climate risk index.
    caption: Climate risk index diagram from the project's climate repository.
    span: half
    light: true
  - id: heat-ensemble
    src: ../../assets/projects/hotspot-stoplight/heat-ensemble.jpg
    alt: >-
      Dot chart of projected 2050 change in hot-season air temperature for ten
      climate models, from 0.73 to 1.38 degrees Celsius, with a dashed line at
      the mean of 1.08.
    span: half
    light: true
  - id: composite-stability
    src: ../../assets/projects/hotspot-stoplight/composite-stability.jpg
    alt: >-
      Horizontal bar chart of how closely the composite agrees with the
      unperturbed run when weights, floor or biodiversity input are changed,
      shown for all results and for the top quintile only.
    span: half
    light: true
links:
  - label: "Cities and Nature: Planning for the Future (UN-Habitat, 2022)"
    url: https://www.urbanagendaplatform.org/resources/cities-and-nature-planning-future
---

The Hotspot Stoplight Project seeks to develop a methodology for the integration of regionally-specific climate risk, biodiversity loss, and land cover change projections into a cartographic product and a high-resolution urban suitability index. The preliminary research focuses on San José, Costa Rica as a case study.

The ultimate goal of this project is to use these projections to inform urban design and planning processes, bringing together data science and design to support the goals of de-siloing knowledge, projecting urban expansion to better understand where habitat loss is likely to occur, reducing habitat degradation and destruction, increasing the accuracy of ecosystem services accounting, and promoting deeper understanding among urban and regional planners of the interconnectedness of the natural and built environments.

In 2022 the project also mapped three cities in the Global South: Honiara, Lilongwe and Morondava. Overlays of risk and asset datasets at the urban and regional scale, read with existing local planning documents, informed green infrastructure recommendations for ecosystem based adaptation and nature-based solutions.

Since 2024 the stoplight analysis has been rebuilt as linked code repositories. Land cover change comes from Random Forest transition models trained by ecoregion and a CLUE-S style allocation of LUH2 land demand, with a hindcast against a no-change baseline. A Random Forest trained on mapped flood events gives flood probability. Heat starts from a hot-season Landsat surface temperature composite, converted to air temperature and heat index and projected to 2050 with 10 CMIP6 models. An integrator weighs these against population and biodiversity intactness for the stoplight index, which Getis-Ord Gi* tests for significant hotspots.

One orchestrator runs the chain for a new geography from a single specification, checked before any step runs. Every output records its run, and a partial open-data route runs the chain without Google Earth Engine.
