# Rock map of England

Open `rock-map.html` in a browser (needs internet), or host this folder on any https site for phone use.

- Edit `rocks.js` (rock and unit notes), `places.js` (built-in mineral sites), `app.js` (the app), then run `node build.mjs`.
- Bedrock, superficial, dyke and fault data: live from the British Geological Survey. Contains British Geological Survey materials © UKRI.
- Localities: mindat.org API with the user's own key (a free account is needed; check Mindat's data licence before publishing).
- Rock descriptions and the built-in site list are general reference notes, not BGS or Mindat text.
- Map library: Leaflet 1.9.4 (licence in `vendor/LICENSE`).
- Cross sections: heights from Terrain Tiles on AWS; the fill below ground is schematic, not a geological model.
