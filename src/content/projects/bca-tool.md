---
title: BCA Tool
section: practice
order: 2
years: "2026"
place: University Heights, Bronx, New York City
role: Analysis and development
deck: A webmap of flood protection designs for University Heights in the Bronx that compares the flooding and building damage under each.
strip: ../../assets/projects/bca-tool/strip.jpg
stripFrames:
  - src: ../../assets/projects/bca-tool/strip-1.jpg
    label: 100-yr · today
  - src: ../../assets/projects/bca-tool/strip-2.jpg
    label: 100-yr · 2080s
  - src: ../../assets/projects/bca-tool/strip.jpg
    label: 500-yr · 2080s
stripStepMs: 900
stripHoldMs: 1800
lead: [seawall-fordham-landing]
figures:
  - id: seawall-fordham-landing
    src: ../../assets/projects/bca-tool/seawall-fordham-landing.jpg
    caption: "Seawall Fordham Landing: 500-year storm, 2080s sea-level rise."
    alt: Webmap of both banks of the Harlem River at University Heights with flood depth in shades of blue, buildings, roads and rail lines in red where flooded, a green seawall line along the riverbank, and a sidebar of scenario controls above an impact summary reporting 299 flooded buildings, $13.2M in damage and $0.4M in avoided damage.
    span: full
    light: true
  - id: no-protection
    src: ../../assets/projects/bca-tool/no-protection.jpg
    caption: "No Protection, same storm and sea level."
    alt: The same webmap with no protection selected, with no seawall line on the riverbank and an impact summary reporting 302 flooded buildings and $13.6M in damage.
    span: half
    light: true
  - id: seawall-detail
    src: ../../assets/projects/bca-tool/seawall-detail.jpg
    caption: "Detail of Seawall Fordham Landing. Captures omit the basemap."
    alt: Close map view of a dark green seawall line along the river edge enclosing a strip of beige elevated land with purple proposed buildings, two large ochre buildings marked protected beside it, red flooded rail lines, and a legend for flood depth, assets and protection measures.
    span: wide
    light: true
links:
  - label: Live webmap
    url: https://one-bcatool.pages.dev/
---

The BCA Tool tests flood protection designs for University Heights, on the Bronx shore of the Harlem River. Designs drawn in Rhino are converted to map geometry: seawalls, pump stations and raised ground carrying proposed buildings. Each is run through Deltares' FloodAdapt framework and its compound flood model, SFINCS. The storms are 100-year and 500-year events combining surge and rainfall, at present sea level and with the 2080s high-end sea-level rise projected by the New York City Panel on Climate Change. The 100-year surge is set to FEMA's base flood elevation for the Harlem River and the 500-year surge to a higher, interpolated estimate, with a high tide added to both.

The webmap covers both banks of the river and compares each design with a no-protection run. It shows flood depth and marks every building, road and rail line as flooded, protected or not at risk. Building damage comes from HAZUS-MH depth-damage curves applied to flood depth above an assumed first-floor height.

The summary reports flooded buildings, total and avoided damage, and miles of road and rail flooded or protected. Avoided damage is the benefit side of a benefit-cost analysis. The tool does not estimate construction costs, and its legend describes it as a planning-level flood model.
