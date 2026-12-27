# Rock map of England

Hosted over https this is an installable app: `sw.js` keeps the app, England's 1:625,000 geology (`data/`) and saved areas on the device. `rock-map.html` is a one-file copy for a computer and needs internet.

- Edit `rocks.js` (rock and unit notes), `places.js` (built-in mineral sites), `app.js` (the app), then run `node build.mjs`.
- Bedrock, superficial, dyke and fault data: live from the British Geological Survey. Contains British Geological Survey materials © UKRI.
- Localities: mindat.org API with the user's own key (a free account is needed; check Mindat's data licence before publishing).
- Rock descriptions and the built-in site list are general reference notes, not BGS or Mindat text.
- Map library: Leaflet 1.9.4 (licence in `vendor/LICENSE`).
- Cross sections: heights from Terrain Tiles on AWS; the fill below ground is schematic, not a geological model.
- `data/`: BGS Geology 625k, packed by `tools/pack.py`. Contains British Geological Survey materials © UKRI (Open Government Licence). `towns.json`: GeoNames, CC BY 4.0.
- Fonts: Barlow (SIL Open Font Licence, `fonts/LICENSE`).
- After changing files in `data/`, raise the `data-1` number in `sw.js`.
