---
title: ONE-map
section: practice
order: 1
years: 2026 – present
role: Design and development
deck: A reproducible mapping engine and web studio for One Architecture & Urbanism's analysis maps.
credit: Built for One Architecture & Urbanism
strip: ../../assets/projects/one-map/strip.jpg
stripFrames:
  - src: ../../assets/projects/one-map/strip.jpg
    label: Bridgeport
  - src: ../../assets/projects/one-map/strip-b.jpg
    label: New Haven
  - src: ../../assets/projects/one-map/strip-c.jpg
    label: Kittery
  - src: ../../assets/projects/one-map/strip-d.jpg
    label: San Leandro
  - src: ../../assets/projects/one-map/strip-f.jpg
    label: Kingston
stripStepMs: 1300
# Only matters where the strip is drawn narrower than the file (the printed
# section opener): keep the right side, which holds the downtown labels whole.
stripPosition: 100% 50%
lead: [sheet-bridgeport]
figures:
  - id: sheet-bridgeport
    src: ../../assets/projects/one-map/sheet-bridgeport.jpg
    alt: >-
      Map sheet titled Utility Infrastructure & 2075 Flood: a coastal city's
      neighborhoods with highways in rust red, rail, transmission lines in
      yellow, parks in green, substations, plants and sewer outfalls as dots,
      flood extents in light blue and stormwater ponding in indigo, beside a
      legend and scale bar.
    caption: A hybrid map sheet made with ONE-map (Bridgeport, Connecticut).
    span: wide
    light: true
panels:
  - id: data-library
    title: Data library
    note: "Datasets are staged into a shared library with a source record, and every analysis reads from it."
    cards:
      - name: "Elevation"
        line: "USGS 3DEP bare-earth terrain at 1 m or 1/3 arc-second"
      - name: "Flood and tides"
        line: "FEMA flood zones and base flood elevations, NOAA storm surge and tidal datums"
      - name: "Water"
        line: "USGS NHDPlus HR flowlines and hydrologic units"
      - name: "OpenStreetMap"
        line: "Streets, parks, water and place names through Overpass"
      - name: "Census and health"
        line: "ACS tables, CDC social vulnerability index and PLACES health measures"
      - name: "Land and ecology"
        line: "NLCD impervious cover, NWI wetlands, NAIP imagery and LANDFIRE"
      - name: "Heat and air"
        line: "Landsat surface temperature, satellite PM2.5 and EPA ozone"
      - name: "Local GIS"
        line: "City, county and state layers such as parcels, zoning and sewers"
  - id: analyses
    title: Analyses
    note: "50 analysis executors, grouped here by family."
    cards:
      - name: "Flood"
        line: "FEMA depth and zones, sea-level rise, storm surge and published flood models"
      - name: "Stormwater and groundwater"
        line: "Rainfall ponding over terrain or the sewer network, depth to groundwater"
      - name: "Coast"
        line: "Wave exposure index from fetch and wind"
      - name: "Terrain and drainage"
        line: "Bare-earth elevation, watersheds, sewersheds and soils"
      - name: "Heat and air"
        line: "Surface heat hotspots from Landsat, PM2.5 and ozone"
      - name: "People"
        line: "Social vulnerability, redlining, energy burden, 311 calls and tract typologies"
      - name: "Flood exposure"
        line: "Flooded parcels by use, and exposed roads, buildings and underpasses"
      - name: "Land use and zoning"
        line: "Land cover and use, zoning height and floor area capacity"
      - name: "Ecology"
        line: "Parks and green space, habitats and historic ecology"
      - name: "Infrastructure and reference"
        line: "Facilities, networks, capital projects, districts and historic maps"
  - id: studio
    title: Studio
    note: "A web app that takes each map through five steps."
    cards:
      - name: "Locate"
        line: "Pick the area of interest and frame named crops of it"
      - name: "Research"
        line: "An agent finds candidate sources and the place's physical constants"
      - name: "Download"
        line: "Chosen sources are staged into the library with a source record"
      - name: "Analyze"
        line: "Review inputs, method and parameters, then lock them"
      - name: "Visualize"
        line: "Edit text, legend and layers, render, then sign"
      - name: "Map viewer"
        line: "Layers of the place on a web map, with exports drawn in a crop's frame"
      - name: "Hybrids"
        line: "Several analyses combined on one sheet"
  - id: outputs
    title: Outputs and checks
    cards:
      - name: "JPG"
        line: "The Studio's primary page, quality 95"
      - name: "Layered SVG"
        line: "Named layers for Illustrator, written by Studio renders"
      - name: "PNG, DXF and QGZ"
        line: "On request, for print, Rhino or AutoCAD, and QGIS"
      - name: "Manifest"
        line: "Datasets, checksums and code version, recorded for reruns"
      - name: "Signing"
        line: "Each signature names a person; files are checked against the render's checksums"
      - name: "License gate"
        line: "Maps from data whose terms bar copies get no share link or download"
      - name: "Place profile"
        line: "Each place's physical constants with their sources; a missing one stops the map"
      - name: "Gallery and share links"
        line: "A gallery of each place's maps, and client links for signed ones"
---

ONE-map is the mapping engine and web studio behind One Architecture & Urbanism's analysis maps. Each map is declared as a specification (bounding box, layers, page size, projection) and rendered to JPG, and in the Studio to a layered SVG as well, with a manifest of datasets, checksums and code version for reruns.

Its 50 analysis executors read a staged data library. They include flood depth from FEMA base flood elevations raised for sea-level rise, watershed and sewershed delineation, and a wave exposure index after Burrows et al. (2008). Staged datasets carry a source record (agency, vintage, license and checksum), and a license gate withholds share links and downloads for maps drawn from data whose terms bar redistribution. If a place's profile lacks a physical constant a map needs, the map stops and borrows nothing from a neighbor.

The Studio, a FastAPI and Leaflet web app, takes each map through five steps: locate, research, download, analyze and visualize. Signing ties a map to a named person and its checksum receipt. The system is written to be driven by Claude Code agents under house rules, and was developed with them.
