---
title: Site Screening Models
section: practice
order: 6
years: "2025"
place: New York City
role: Analysis and development
deck: Five weighted index models ranking New York City sites and streets for resilience hubs, solar and cooling.
strip: ../../assets/projects/site-screening-models/strip.jpg
lead: [cool-pavement-east-harlem]
figures:
  - id: solar-rooftops
    src: ../../assets/projects/site-screening-models/solar-rooftops.jpg
    caption: "Basemap: Esri World Imagery."
    alt: Satellite map of New York City covered in orange circles that grow larger and redder where a site's estimated annual solar yield is higher.
    span: full
  - id: cool-corridors
    src: ../../assets/projects/site-screening-models/cool-corridors.jpg
    caption: "Basemap: Esri Light Gray Canvas."
    alt: Pale gray map of New York City with neighborhood outlines and orange to red street segments marking the highest-ranked streets for the Cool Corridors scenario.
    span: wide
  - id: cool-corridors-brooklyn
    src: ../../assets/projects/site-screening-models/cool-corridors-brooklyn.jpg
    caption: "Basemap: Esri Light Gray Canvas."
    alt: Gray street map of eastern Brooklyn and southern Queens with orange priority street segments clustered inside two outlined neighborhoods.
    span: wide
  - id: cool-pavement-east-harlem
    src: ../../assets/projects/site-screening-models/cool-pavement-east-harlem.jpg
    caption: "Basemap: Esri Light Gray Canvas."
    alt: Gray street map of East Harlem with a neighborhood outline and orange to dark red avenue and cross-street segments, the darkest running along one avenue.
    span: half
  - id: solar-dark
    src: ../../assets/projects/site-screening-models/solar-dark.jpg
    caption: "Basemap: Esri Dark Gray Canvas."
    alt: Dark map of New York City with yellow to red circles for public facilities, densest along Manhattan and the western Bronx.
    span: half
links:
  - label: Rooftop solar model on GitHub
    url: https://github.com/ONE-Analysis/solar
  - label: Parks model on GitHub
    url: https://github.com/ONE-Analysis/ParksCensus
  - label: Streets model on GitHub
    url: https://github.com/ONE-Analysis/streets
---

The Site Screening Models rank New York City facilities, rooftops, parking lots, parks and streets as sites for resilience hubs, solar arrays and cooling measures. Five Python pipelines score sites as weighted sums of min-max normalized hazard, vulnerability and opportunity indices, with adjustable weights, and publish each result as an interactive webmap.

The rooftop model estimates annual solar yield per building from monthly radiation, roof area, panel density and efficiency, less shading from neighboring buildings. The resilience hub model combines eight indices, among them solar potential, flood and heat hazard and the population within 2,000 feet. The parking model screens lots of at least 10,000 square feet with a hybrid heat and flood index. The parks model weighs hazard and vulnerability against capital investment since 2018, favoring parks that have received less. The streets model scores road segments on 11 indices, such as tree canopy gap, pedestrian demand and pavement condition, for Cool Corridors and Cool Pavement scenarios.

Hazard inputs include Landsat 9 surface temperature, FEMA flood maps and the city's 2080 stormwater scenario.
