// Reference notes for the rock types and named units that BGS map descriptions mention.
// General field-geology knowledge, written for this app; proportions are typical, not measured at any site.
// m: matched against the BGS description. min: [mineral, typical share, swatch colour, weight].
// pat: how the hand-specimen swatch is drawn.
const ROCKS = [
{id:'dolerite',name:'Dolerite',m:/dolerite|diabase|microgabbro|mafic igneous/i,cls:'Igneous, shallow intrusion',pat:'fine',bg:'#4b5152',
 looks:'Dark grey to greenish black, heavy and tough, with crystals just visible to the eye (about 1 mm). Pale feldspar laths give fresh faces a salt-and-pepper glint. Weathers to an orange-brown skin, often in rounded onion-skin boulders; sills and dykes cool into columns.',
 min:[['Plagioclase feldspar (labradorite)','45–55%','#b9beb8',45],['Augite (pyroxene)','30–40%','#23302c',35],['Magnetite and ilmenite','5–8%','#0d0f10',7],['Quartz, chlorite or olivine','Minor','#6f8568',8]],
 test:'Too hard for a knife. Often tugs a magnet slightly. No fizz with acid, except in calcite veins.',
 dep:'Quarried for roadstone. Joints can carry calcite, pectolite, prehnite, chlorite, pyrite and quartz. Limestone beside it may be baked to marble; shale to spotted hornfels.'},
{id:'basalt',name:'Basalt',m:/basalt|mafic lava|mafic tuff|hawaiite|spilite/i,cls:'Igneous, lava',pat:'fine',bg:'#3b3f42',
 looks:'Dark grey to black and so fine-grained that crystals are hard to see. May have gas bubbles, or bubbles filled with white or green minerals (amygdales). Old lavas turn greenish or purplish.',
 min:[['Plagioclase feldspar','40–55%','#8d9390',35],['Augite (pyroxene)','30–40%','#1f2826',35],['Olivine (often altered)','0–15%','#6d7a3d',10],['Magnetite','5–8%','#0c0d0e',8]],
 test:'Hard, dense and dark. Scratches glass. No fizz unless calcite fills the bubbles.',
 dep:'Bubbles can hold agate, quartz, calcite, chlorite, epidote and zeolites. Crushed for aggregate.'},
{id:'andesite',name:'Andesite',m:/andesit|dacit|trachy/i,cls:'Igneous, lava',pat:'porph',bg:'#6d7376',
 looks:'Mid grey, green-grey or purplish, very fine-grained with scattered white feldspar and dark pyroxene crystals. Often streaky or broken into blocks at flow margins.',
 min:[['Plagioclase feldspar (andesine)','55–65%','#d8dbd3',45],['Pyroxene or hornblende','15–30%','#26332e',22],['Quartz','Under 10%','#c4c8c8',6],['Chlorite and epidote (alteration)','Variable','#6e8a5a',10]],
 test:'Hard; look for white rectangular crystals in a dull, fine background.',
 dep:'In the Lake District, veins through these rocks carry copper, lead and haematite. Garnet occurs in some Borrowdale lavas and sills.'},
{id:'rhyolite',name:'Rhyolite and felsite',m:/rhyolit|felsite|felsic|quartz.?porphyry|elvan|ignimbrite/i,cls:'Igneous, lava or minor intrusion',pat:'porph',bg:'#cdb2a0',
 looks:'Pale pink, cream or grey, flinty and very fine-grained, sometimes with glassy quartz and pink feldspar crystals or wavy flow bands. Breaks into sharp splinters.',
 min:[['Quartz','25–35%','#a9adb2',30],['Alkali feldspar','40–50%','#e4a58e',40],['Plagioclase feldspar','10–20%','#eee3d3',15],['Biotite','Minor','#2d2523',5]],
 test:'Scratches steel easily. Pale colour and lack of visible grains separate it from granite.',
 dep:'Used for roadstone and, in prehistory, stone axes. Cornish elvan dykes often run alongside tin and copper lodes.'},
{id:'lamprophyre',name:'Lamprophyre',m:/lamprophyr|minette|kersantite|camptonite/i,cls:'Igneous, dyke rock',pat:'porph',bg:'#5b4a40',
 looks:'Dark brown-grey dyke rock studded with shiny brown mica flakes or black hornblende needles. Weathers quickly to a crumbly brown gravel, so dykes often form a notch rather than a ridge.',
 min:[['Biotite or phlogopite mica','20–35%','#a9743a',35],['Hornblende or augite','15–30%','#1c211f',25],['Alkali feldspar and plagioclase','30–45%','#bfa791',30],['Apatite, carbonate','Minor','#e9e3cf',7]],
 test:'Glittering mica plates that flake off with a fingernail are the giveaway.',
 dep:'Rarely mineralised in England, but may carry fragments of deep crust.'},
{id:'granite',name:'Granite',m:/granit|granodiorite|granophyre|monzogranite|microgranite|aplite|pegmatite|tonalite/i,cls:'Igneous, deep intrusion',pat:'coarse',bg:'#d9cfc6',
 looks:'Pale grey, white or pink with large interlocking crystals you can pick out by eye. Glassy grey quartz, blocky feldspar and flecks of black mica. Weathers to rounded tors and coarse sandy grit.',
 min:[['Quartz','25–35%','#9ea3a8',30],['Orthoclase or microcline feldspar','25–40%','#e3b3a0',33],['Plagioclase feldspar','15–30%','#f4f0e8',22],['Biotite and muscovite mica','5–15%','#2a2423',11],['Tourmaline','Minor, south-west','#101418',3]],
 test:'Quartz scratches glass; feldspar shows flat, flashing faces; mica peels.',
 dep:'South-west England: cassiterite (tin), wolframite, chalcopyrite, arsenopyrite, tourmaline, topaz, fluorite, uranium minerals and kaolin (china clay). Also a source of lithium micas.'},
{id:'gabbro',name:'Gabbro and diorite',m:/(?<!micro)gabbro|(?<!grano)diorite|appinite/i,cls:'Igneous, deep intrusion',pat:'coarse',bg:'#6b706c',
 looks:'Coarse, dark and heavy. White or grey feldspar mixed with black or bronzy green crystals several millimetres across.',
 min:[['Plagioclase feldspar','45–60%','#d3d6cc',48],['Pyroxene (augite, diallage)','25–40%','#2f3a32',32],['Hornblende','0–20%','#141a18',12],['Magnetite and ilmenite','2–8%','#0b0c0d',6]],
 test:'As heavy as dolerite, but with crystals large enough to see plainly.',
 dep:'May hold titanium-rich ilmenite and iron sulphides. Quarried as roadstone and armour stone.'},
{id:'serpentinite',name:'Serpentinite and peridotite',m:/serpentin|peridotit|ultramafic|dunite|picrit/i,cls:'Igneous or altered mantle rock',pat:'vein',bg:'#4d4a3c',
 looks:'Greasy or waxy dark green, red and black, mottled like snakeskin and laced with white, silky veins. Feels smooth and slightly soapy.',
 min:[['Serpentine group','60–90%','#4d6b45',60],['Relict olivine and pyroxene','5–30%','#7a3b30',18],['Magnetite','2–8%','#0e0f0f',7],['Talc, chrysotile and calcite veins','Minor','#e6eadb',10]],
 test:'A knife scratches it. Do not break or rub fibrous veins: they can be chrysotile asbestos.',
 dep:'On the Lizard: native copper, steatite (soapstone), chromite and datolite are recorded. Worked as ornamental stone.'},
{id:'tuff',name:'Volcanic tuff and breccia',m:/tuff|volcaniclastic|pyroclastic|agglomerate|volcanic/i,cls:'Volcanic ash rock',pat:'clast',bg:'#80908a',
 looks:'Grey-green, bedded or streaky, made from ash and angular fragments of lava. Fine varieties split into the well-known green Lakeland slate.',
 min:[['Volcanic rock fragments','Variable','#5a6a66',35],['Feldspar and quartz crystal chips','20–40%','#d5d6c9',25],['Chlorite and epidote','10–30%','#6b9368',22],['Fine altered ash','Remainder','#9aa69f',15]],
 test:'Look for angular chips of different colours on a wet face.',
 dep:'Lake District veins cut these rocks: chalcopyrite, galena, haematite, and graphite at Seathwaite.'},
{id:'limestone',name:'Limestone',m:/limestone|oolit|packstone|wackestone|grainstone|cornbrash|marlstone/i,cls:'Sedimentary, carbonate',pat:'fossil',bg:'#c9c4b4',
 looks:'Pale to dark grey or honey-coloured. May hold shells, corals and crinoid discs, or be made of tiny round grains like fish roe (oolite). Forms pavements, scars, dry valleys and caves.',
 min:[['Calcite','85–98%','#e8e3d2',75],['Dolomite','0–10%','#d0b58c',8],['Clay and quartz silt','1–10%','#8b8a80',10],['Chert, pyrite, organic matter','Minor','#3d3e40',4]],
 test:'A drop of vinegar or dilute acid fizzes. A knife scratches it with ease.',
 dep:'Northern Pennines, Derbyshire and Mendip: galena, sphalerite, fluorite, baryte, witherite and calcite in veins. West Cumbria: haematite replacing limestone. Good hunting for fossils.'},
{id:'dolostone',name:'Dolostone (dolomitic limestone)',m:/dolostone|dolomit|magnesian/i,cls:'Sedimentary, carbonate',pat:'fossil',bg:'#ddc58f',
 looks:'Buff, cream or yellow, sugary-textured and often full of small holes. May form ball-shaped concretions, as on the Durham coast.',
 min:[['Dolomite','70–95%','#e6cf96',72],['Calcite','5–25%','#f5efdf',15],['Clay, iron oxides','Minor','#a97a3f',8]],
 test:'Fizzes only weakly, or only when powdered: that separates it from limestone.',
 dep:'Cavities can hold calcite, baryte, fluorite and traces of galena. Building stone and a source of magnesia.'},
{id:'chalk',name:'Chalk',m:/chalk/i,cls:'Sedimentary, carbonate',pat:'flint',bg:'#f3f0e4',
 looks:'Pure white, soft and powdery, marking the hands. Rows of black flint nodules with a white rind follow the bedding. Forms smooth downs and sea cliffs.',
 min:[['Calcite (microscopic coccolith plates)','90–99%','#fbf9f0',80],['Flint (microcrystalline quartz)','0–5%','#2c2e33',7],['Clay','1–10%','#d2cdb8',8],['Pyrite or marcasite','Minor','#a8863a',2]],
 test:'Writes on slate and fizzes hard with acid. Flint scratches glass.',
 dep:'Flint, rusty marcasite nodules with radiating brassy crystals inside, and fossil urchins, belemnites and sponges.'},
{id:'ironstone',name:'Ironstone',m:/ironstone|ferruginous/i,cls:'Sedimentary, iron-rich',pat:'ooid',bg:'#a3602f',
 looks:'Rusty orange-brown outside, green-grey to blue inside, noticeably heavy. Often packed with small round ooids or box-like limonite shells.',
 min:[['Siderite','20–50%','#8c7657',30],['Berthierine (chamosite)','10–40%','#667550',25],['Goethite and limonite','10–60%','#b2571d',35],['Quartz and calcite','5–30%','#dfd3b6',10]],
 test:'Heavy for its size, with a yellow-brown streak.',
 dep:'Worked for iron in Cleveland, Northamptonshire and Lincolnshire. Nodules can contain sphalerite, galena or fossils.'},
{id:'conglomerate',name:'Conglomerate and breccia',m:/conglomerat|breccia|pebble/i,cls:'Sedimentary, coarse',pat:'clast',bg:'#b98263',
 looks:'Natural concrete: pebbles (conglomerate) or angular pieces (breccia) in a sandy matrix, commonly red-brown in the Permian and Triassic of England.',
 min:[['Quartzite and vein-quartz pebbles','Variable','#cdb8a6',38],['Local rock fragments','Variable','#7b5a4c',25],['Quartz sand matrix','20–40%','#d99f73',25],['Haematite or calcite cement','2–15%','#8f3524',8]],
 test:'Check whether the pebbles are round or angular, and whether the cement fizzes.',
 dep:'May carry copper, lead or baryte cement. Pebbles are a sample of older rocks, some from well outside the area.'},
{id:'sandstone',name:'Sandstone',m:/sandstone|gritstone|arenite|quartzite|\bgrit\b|psammite|\bsands?\b(?! and gravel)/i,cls:'Sedimentary, sandy',pat:'bedded',bg:'#cda06c',
 looks:'Buff, brown, grey or red, with sand grains you can see and feel. Often shows sloping cross-bedding left by rivers or desert dunes. Coarse, feldspar-rich grits form Pennine edges.',
 min:[['Quartz','65–95%','#e4c79a',65],['Feldspar','0–25%','#e7ad8d',14],['Mica and rock fragments','1–15%','#6c5a46',9],['Haematite, silica or calcite cement','2–15%','#a34b28',9]],
 test:'Feels like sandpaper. Grains scratch glass. Only a calcite cement fizzes.',
 dep:'Copper minerals occur in Triassic sandstone at Alderley Edge. Pennine sandstones host lead, zinc and baryte veins. Building stone, silica sand and important aquifers.'},
{id:'greywacke',name:'Greywacke',m:/wacke|turbidit/i,cls:'Sedimentary, deep-sea',pat:'bedded',bg:'#7c8280',
 looks:'Hard, dark grey, muddy sandstone in repeated beds that fine upwards into slaty mudstone.',
 min:[['Quartz','30–50%','#bcc0bd',35],['Feldspar','10–25%','#d9d6c8',18],['Rock fragments','15–30%','#50565a',22],['Clay and chlorite matrix','15–40%','#6b7a70',22]],
 test:'Tougher and darker than ordinary sandstone; look for graded beds.',
 dep:'Cut by quartz veins, locally with lead, copper, antimony or cobalt minerals.'},
{id:'slate',name:'Slate, phyllite and schist',m:/slat[ey]|slate|phyllite|schist|pelite|gneiss|metamorphic|hornfels|amphibolite/i,cls:'Metamorphic',pat:'foliated',bg:'#606a7a',
 looks:'Slate splits into thin flat sheets, dull to silky, blue-grey, green or purple. Schist and gneiss are shinier or banded, with visible mica.',
 min:[['Muscovite and chlorite','40–60%','#7f8f92',45],['Quartz','20–40%','#c6cbd0',28],['Feldspar','5–15%','#aeb0ac',10],['Pyrite, andalusite, garnet or graphite','Minor','#33373d',7]],
 test:'Splits along cleavage, which may cross the original bedding.',
 dep:'Pyrite cubes and quartz veins. In Devon and Cornwall (killas), slate hosts many tin, copper, tungsten, lead and arsenic lodes.'},
{id:'gypsum',name:'Gypsum, anhydrite and salt',m:/gypsum|anhydrite|halite|evaporite|rock.?salt/i,cls:'Sedimentary, evaporite',pat:'vein',bg:'#e4d3cb',
 looks:'White, pink or orange, satiny fibrous veins or massive sugary beds within red mudstone. Salt is dissolved away near the surface.',
 min:[['Gypsum or anhydrite','50–95%','#fbeeea',65],['Halite','Variable at depth','#e2a88f',12],['Red clay','5–30%','#9c4a36',18]],
 test:'Gypsum scratches with a fingernail and does not fizz.',
 dep:'Alabaster, satin spar and selenite; worked for plaster in Cumbria, Nottinghamshire and Sussex.'},
{id:'coal',name:'Coal measures',m:/\bcoal\b/i,cls:'Sedimentary, with coal',pat:'bedded',bg:'#54524e',
 looks:'Repeating grey mudstone, siltstone and buff sandstone with black coal seams and pale rootlet-filled seatearth.',
 min:[['Clay minerals (kaolinite, illite)','40–60%','#74736f',42],['Quartz','20–40%','#c9b892',28],['Coal macerals','Seams','#111214',18],['Siderite and pyrite','2–10%','#9a6a35',8]],
 test:'Coal is very light, black and dusty. Ironstone nodules are surprisingly heavy.',
 dep:'Coal, fireclay and siderite ironstone nodules, some holding plant fossils, millerite, galena or sphalerite. Old workings are a hazard.'},
{id:'mudstone',name:'Mudstone and clay',m:/mudstone|argillaceous|shale|siltstone|\bclay\b(?!.{0,6}flint)|\bmarl\b|claystone|\bsilt\b|lias/i,cls:'Sedimentary, muddy',pat:'laminated',bg:'#7f8588',
 looks:'Grey, blue-grey, green or red, with grains too fine to see. Crumbly or flaky when dry and sticky when wet. Forms low, damp ground and landslipped slopes.',
 min:[['Clay minerals (illite, kaolinite, smectite)','50–70%','#8c9396',55],['Quartz silt','15–35%','#c5c3b6',22],['Calcite or siderite','0–20%','#d9cfae',12],['Pyrite and organic matter','1–8%','#2f3032',7]],
 test:'Smooth on the teeth or nail; silt feels gritty. Limy varieties fizz.',
 dep:'Selenite crystals, pyrite, septarian nodules with calcite and, in marine beds, ammonites and other fossils. Red mudstone may hold gypsum and celestine.'},
{id:'claywithflints',name:'Clay-with-flints',m:/clay.with.flints/i,sup:1,cls:'Superficial, residual',pat:'clast',bg:'#a5603c',
 looks:'Sticky red-brown clay packed with broken flints, capping chalk hilltops.',
 min:[['Clay minerals','40–70%','#b26a43',50],['Flint','20–50%','#3a3b40',30],['Quartz sand','5–20%','#dcb98b',12],['Iron and manganese oxides','2–8%','#5b2416',6]],
 test:'Chalk lies beneath, but the clay itself rarely fizzes.',dep:'Flint nodules, some with chalcedony or quartz linings; stone tools have been found on it.'},
{id:'till',name:'Glacial till (boulder clay)',m:/\btill\b|diamicton|boulder clay|glacial(?!.*sand)/i,sup:1,cls:'Superficial, glacial',pat:'clast',bg:'#8f7a63',
 looks:'Unsorted stiff clay with stones of every size and type, left beneath an ice sheet. Usually brown, red-brown or grey.',
 min:[['Clay and rock flour','50–80%','#97806a',55],['Mixed pebbles and boulders','10–35%','#5d6366',25],['Quartz sand','10–30%','#cbb388',15]],
 test:'Look for scratched, flat-faced stones.',dep:'Ice-carried stones. Eastern England yields Scandinavian rhomb porphyry, Shap granite, jet and amber on the coast.'},
{id:'gravel',name:'Sand and gravel',m:/sand and gravel|gravel|river terrace|glaciofluvial/i,sup:1,cls:'Superficial, river or meltwater',pat:'clast',bg:'#d3a868',
 looks:'Loose, bedded sand and rounded pebbles, often orange-stained and forming flat terraces or low mounds.',
 min:[['Quartz sand','40–70%','#e8cb95',45],['Flint, quartzite or local pebbles','25–55%','#8a6f58',38],['Iron oxides','1–5%','#b4591f',5]],
 test:'Rinse a handful and sort the pebbles by type.',dep:'Aggregate. May yield agate, carnelian, jasper, flint fossils and heavy minerals such as tin in south-west streams.'},
{id:'alluvium',name:'Alluvium and tidal mud',m:/alluvium|clay, silt|silt and clay|tidal flat|lacustrine|marsh/i,sup:1,cls:'Superficial, river or estuary',pat:'laminated',bg:'#a8a183',
 looks:'Soft grey or brown silt, clay and sand under flat, flood-prone ground beside rivers and estuaries.',
 min:[['Clay minerals','30–60%','#9a957d',45],['Quartz silt and sand','30–60%','#d9cfa9',40],['Organic matter','1–15%','#3c372c',10]],
 test:'Cuts like butter when wet; no hard bedrock nearby.',dep:'Blue vivianite may form in peaty layers. Heavy minerals gather in gravel bars.'},
{id:'peat',name:'Peat',m:/\bpeat\b/i,sup:1,cls:'Superficial, organic',pat:'laminated',bg:'#3b2c20',
 looks:'Dark brown to black, wet, fibrous plant remains. Found on moor tops and in old wetlands.',
 min:[['Part-rotted plant matter','80–95%','#4a3626',80],['Water-lain silt','5–20%','#8f8064',12]],
 test:'Very light when dry; squeezes out brown water.',dep:'Preserved wood and pollen, occasional bog iron and vivianite. Protected habitat: do not dig.'},
{id:'head',name:'Head',m:/\bhead\b|colluvium|solifluction|landslip|landslide|scree|talus/i,sup:1,cls:'Superficial, slope deposit',pat:'clast',bg:'#b0946f',
 looks:'Stony, earthy debris that crept or slid downhill, mostly in cold climates. Stones are angular and match the slope above.',
 min:[['Clay, silt and sand','40–80%','#b89c76',55],['Angular local stones','20–60%','#746555',38]],
 test:'Follow the stones uphill to find their source.',dep:'Loose vein minerals here can point to a vein upslope.'},
{id:'brickearth',name:'Brickearth, loess and blown sand',m:/brickearth|loess|blown sand|coversand/i,sup:1,cls:'Superficial, wind-blown',pat:'fine',bg:'#cfae74',
 looks:'Even-grained yellow-brown silt, or loose dune sand.',min:[['Quartz','60–85%','#e6cd97',70],['Feldspar and clay','10–30%','#b9905e',20],['Calcite or shell','0–10%','#f4ecd6',8]],
 test:'Silt feels like flour; it holds a vertical face when dry.',dep:'Formerly dug for bricks.'}
];

// Named units override or add to the generic notes.
const UNITS = [
[/whin sill/i,'Whin Sill','A sheet of quartz dolerite injected about 295 million years ago. It carries stretches of Hadrian\'s Wall, High Force and Bamburgh Castle. In Teesdale its heat turned limestone into crumbly "sugar limestone". Pectolite, prehnite, chlorite and pyrrhotite occur in and beside it.'],
[/cleveland|armathwaite/i,'Cleveland–Armathwaite Dyke','A Palaeogene dyke, about 58 million years old, thought to have come from the Mull volcanic centre. It crosses northern England towards the North York Moors; the rock is a fine basaltic andesite with small feldspar crystals. Old trench-like whinstone quarries mark its line.'],
[/shap/i,'Shap Granite','Early Devonian granite famous for salmon-pink orthoclase crystals up to several centimetres long. Joints carry molybdenite, pyrite, fluorite and bismuth minerals.'],
[/skiddaw/i,'Skiddaw Group or Granite','Dark Ordovician mudstone and sandstone, baked around the hidden Skiddaw Granite into spotted chiastolite slate. The Caldbeck Fells veins nearby are noted for lead, copper and tungsten minerals.'],
[/borrowdale/i,'Borrowdale Volcanic Group','Ordovician lavas and tuffs, roughly 450 million years old, forming the high central Lake District fells. Graphite was mined at Seathwaite and copper at Coniston.'],
[/lizard|landewednack/i,'Lizard Complex','A slice of ancient ocean floor and mantle, with serpentinite, gabbro and schist. Native copper and soapstone are recorded.'],
[/great scar|carboniferous limestone|peak limestone|yoredale|alston formation|bee low|monsal dale/i,'Carboniferous limestone','Tropical-sea limestone about 330–345 million years old. Host to the northern Pennine and Derbyshire lead, zinc, fluorite and baryte veins.'],
[/millstone grit|pennine .*grit/i,'Millstone Grit','River-delta sandstone and mudstone about 315–330 million years old. Coarse, feldspar-rich grit once cut into millstones.'],
[/mercia mudstone/i,'Mercia Mudstone Group','Red Triassic desert mudstone with gypsum, salt and, near Bristol, celestine.'],
[/sherwood sandstone/i,'Sherwood Sandstone Group','Red and buff Triassic river and dune sandstone. At Alderley Edge it holds copper, lead and cobalt minerals.'],
[/lias/i,'Lias Group','Early Jurassic marine mudstone and limestone, rich in ammonites and marine reptiles at Lyme Regis and Whitby. Whitby jet comes from the upper part.'],
[/oxford clay/i,'Oxford Clay','Jurassic marine clay with ammonites, belemnites, pyrite and clear selenite crystals.'],
[/london clay/i,'London Clay','Eocene marine clay, about 50 million years old, with selenite, pyrite, septarian nodules, fossil sharks\' teeth and seeds.'],
[/gault/i,'Gault','Early Cretaceous blue-grey clay with pearly ammonites and phosphate nodules.'],
[/cornubian|dartmoor|bodmin|land.?s end|carnmenellis|st\.? austell/i,'Cornubian Batholith','Permian granite, roughly 275–295 million years old, behind the tin, copper, tungsten and china-clay deposits of Cornwall and Devon.'],
[/greensand/i,'Greensand','Cretaceous sandstone coloured by green glauconite, which rusts to orange. Chert and phosphate nodules are common.'],
[/zechstein|cadeby|ford formation|roker/i,'Zechstein Group','Permian dolostone and evaporites of an inland sea, including the "cannonball" limestone at Sunderland.']
];

function matchRocks(text, sup) {
  if (!text) return [];
  return ROCKS.map(r => ({r, i: text.search(r.m)})).filter(x => x.i >= 0)
    .sort((a, b) => (sup ? (b.r.sup||0) - (a.r.sup||0) : (a.r.sup||0) - (b.r.sup||0)) || a.i - b.i).map(x => x.r);
}
const matchUnit = t => UNITS.find(u => u[0].test(t || ''));

// Seed order is fixed, so each rock always draws the same swatch.
function swatch(r) {
  let s = 7; for (const c of r.id) s = s * 31 + c.charCodeAt(0) >>> 0;
  const rnd = () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 >>> 0) / 4294967296);
  const tot = r.min.reduce((a, m) => a + m[3], 0);
  const pick = () => { let t = rnd() * tot; for (const m of r.min) if ((t -= m[3]) <= 0) return m[2]; return r.min[0][2]; };
  const W = 360, H = 150; let g = '';
  const blob = (x, y, a, b, f, n = 6) => { const o = rnd() * 6.28; let p = '';
    for (let i = 0; i < n; i++) { const t = o + i * 6.283 / n, k = .72 + rnd() * .4; p += `${(x + Math.cos(t) * a * k).toFixed(1)},${(y + Math.sin(t) * b * k).toFixed(1)} `; }
    return `<polygon points="${p}" fill="${f}"/>`; };
  const scatter = (n, lo, hi, sq = 1, f = pick, sides = 6) => { for (let i = 0; i < n; i++) { const z = lo + rnd() * (hi - lo); g += blob(rnd() * W, rnd() * H, z, z * sq, f(), sides); } };
  const layers = (step, op) => { for (let y = 0; y < H; ) { const h = step * (.5 + rnd()); g += `<path d="M0 ${y} Q90 ${y + rnd() * 8 - 4} 180 ${y} T360 ${y + rnd() * 6 - 3} V${y + h} H0Z" fill="${pick()}" opacity="${op}"/>`; y += h; } };
  const veins = n => { for (let i = 0; i < n; i++) { const y = rnd() * H; g += `<path d="M0 ${y} C100 ${y + rnd() * 90 - 45} 220 ${y + rnd() * 90 - 45} 360 ${rnd() * H}" stroke="${r.min[r.min.length - 1][2]}" stroke-width="${1 + rnd() * 5}" fill="none"/>`; } };
  ({coarse(){scatter(520, 6, 17)}, fine(){scatter(1100, 1.5, 4.5, .6, pick, 4)}, porph(){scatter(500, 1, 3); scatter(34, 5, 13, .55, () => r.min[0][2], 4)},
    clast(){scatter(300, 1, 3); scatter(46, 6, 24, .75, pick, 8)}, bedded(){layers(16, .55); scatter(900, .8, 2, 1, pick, 5)}, laminated(){layers(5, .6)},
    foliated(){layers(4, .7); scatter(120, 5, 16, .14, pick, 5)}, vein(){scatter(150, 6, 26, .6, () => r.min[Math.floor(rnd() * 2)][2]); veins(9)},
    fossil(){scatter(420, 1, 4); for (let i = 0; i < 24; i++) g += `<circle cx="${rnd() * W}" cy="${rnd() * H}" r="${3 + rnd() * 7}" fill="${r.min[0][2]}" stroke="${r.min[2][2]}" stroke-width="1.6"/>`},
    flint(){scatter(260, 1, 3, 1, () => r.min[2][2]); for (const y of [42, 112]) for (let x = 10; x < W; x += 34 + rnd() * 34) g += `<g stroke="#fff" stroke-width="3">${blob(x, y + rnd() * 8, 13, 7, '#2c2e33', 9)}</g>`},
    ooid(){scatter(700, 2, 5, 1, pick, 10)}})[r.pat]();
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of ${r.name}"><rect width="${W}" height="${H}" fill="${r.bg}"/>${g}</svg>`;
}
