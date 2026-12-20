/**
 * The words of the phrases the vault suggests and of the generator in words mode: common, concrete,
 * easy to type (no accents; the Spanish list keeps the ñ) and between 3 and 10 letters. Each word adds
 * log2(list length) bits, about 9.3 in Spanish and 9.4 in English.
 */
const listOf = (text) => Object.freeze([...new Set(text.trim().split(/\s+/))]);

export const VAULT_WORDS = Object.freeze({
  en: listOf(
    'able acid acorn acrobat actor adapt admit adobe agent album alert alley almond alpha amber ambling ample anchor angle ' +
      'ankle apple apricot apron arcade arena argue armor aroma arrow aspen atlas attic audio autumn avenue award bacon badge ' +
      'badger bagel baker bakery ballet balmy bamboo banjo banner barley barn barrel basil basin batch beach beacon beard ' +
      'beaver beehive beetle belt bench berry bicycle bingo birch biscotti biscuit bison blanket blaze blend blender blimp ' +
      'blossom blue bobcat boiler bonfire bonus border bottle boulder bounce boxcar bracket bramble brave bread breadth ' +
      'breeze brick bridge brioche brisk bronze broom brush bubble bucket buckle budget buffalo bugle bundle burrow butter ' +
      'buttercup button cabbage cabin cable cactus camel cameo camera canal candle canoe canvas canyon capsule caramel carbon ' +
      'cargo carousel carpet carrot cascade cashew castle catalog cathedral cedar cellar cello cement cereal chalk channel ' +
      'chapel charcoal charm cherry chess chestnut chimney chorus cider cinder cinema circle citrus clam clarinet clay cliff ' +
      'clock cloud clover coast cobalt cobra cockpit cocoa coconut comet compass compost condor copper coral cornfield cosmos ' +
      'cotton cougar courtyard cousin cradle crane crater crayon creek crescent cricket crisp crocus crown crumpet crystal ' +
      'cubic cupcake curtain cushion cycle cymbal dagger dahlia dainty daisy dance dawn decade delta denali denim desert ' +
      'dewdrop diesel dimple dingo dinner dipper dolphin domino donkey doorbell dragon dragonfly drawer dream drift driftwood ' +
      'drum dumpling dune eagle earmuff easel echo eclipse eggplant elbow elder elm ember emblem emerald engine envoy equal ' +
      'ermine estate ethic evergreen exile fable fabric fairway falafel falcon fancy feather fence fennel ferret ferry ' +
      'festival fiber fiddle field finch firefly fjord flag flagpole flame flamingo flannel flapjack flask fleet flint ' +
      'flotilla flute focus fog footpath forest fossil fountain fox foxglove frame freckle frost fudge galaxy galleon garden ' +
      'garlic gazebo gazelle gecko gentle geyser ginger glacier glade glider glimmer globe glove goblet golden gondola goose ' +
      'gopher grain granite grape gravel gravy green grove guitar gulf gumdrop habit hailstone hammer hammock hamster harbor ' +
      'harmonica harvest hayride hazel hedgehog heron hickory hiking hilltop hollow honey honeybee hopscotch horizon hornet ' +
      'humble husky hydrant icicle igloo iguana index indigo inkwell inlet iris island ivory jacket jaguar jamboree jasmine ' +
      'jelly jersey jigsaw jukebox jungle juniper kayak kernel kettle keystone kindling kingdom kitten kiwi koala labyrinth ' +
      'ladder lagoon lakeside landmark lantern lapis laptop larkspur lava lemon lentil lettuce lever lighthouse lilac ' +
      'limerick linen lion lizard llama lobster locket lotus lullaby lumber lunar macaw magnet mammoth mandolin mango maple ' +
      'marble marigold market marlin marmalade meadow meerkat melon mentor merit meteor metro midnight milkweed mineral ' +
      'minnow mirror mitten molar mongoose moonbeam moose mosaic moss motor muffin mural museum mustard napkin narwhal ' +
      'nautical nectar needle nickel nightfall noble noodle north nugget nutmeg oasis oatmeal ocean ocelot okra olive omelet ' +
      'onion opal orbit orchard orchid osprey otter outpost overture oxygen paddle palace pancake panda panther papaya paper ' +
      'parade parasol parcel parrot parsley pasta pathway patio peach peacock peanut pebble pelican pencil penguin pepper ' +
      'peppermint periscope pheasant piano pickle pigeon pillow pilot pine pinecone pinwheel pirate pistachio planet ' +
      'playground plaza plover plum polar pony poppy porcupine portal postcard potato prairie pretzel prism puffin pumpkin ' +
      'puzzle quartz quasar quicksand quill quokka rabbit raccoon radar radish raft railway rain rainbow ranch raspberry ' +
      'raven reef rhubarb ribbon ridge river riverbank robin rocket rodeo rooftop rose ruby saddle saffron salmon salsa ' +
      'saltwater sandal sandcastle sapphire sardine satin scarecrow scarf scout seashell season sequoia shadow shelter ' +
      'sherbet shore shrimp silver sketch skyline sled slope smoke snail snowflake songbird sonnet sorbet spark sparrow ' +
      'spearmint spice spinach spiral sponge spring spruce squash squid stable stamp stardust starfish starling statue stone ' +
      'storm stream summit sundial sunflower sunset swan sweater syrup table tablet tadpole talon tamarind tambourine tango ' +
      'tapir teapot teardrop telescope temple thimble thistle thunder thyme tiger timber tinsel toast toboggan tomato topaz ' +
      'torch toucan tower trail treehouse trombone truffle trumpet tulip tundra turnip turtle tuxedo twilight umbrella ' +
      'unicorn upland valley vanilla velvet vineyard violet violin voyage vulture waffle walkway walnut walrus wander water ' +
      'waterfall wave wheat whistle wildflower willow windmill window winter wizard wombat woodland wool yacht yam yarrow ' +
      'yellow yogurt zebra zenith zephyr zigzag zinc ',
  ),
  es: listOf(
    'abanico abeja abismo abrigo acantilado acero acorde acuarela agua aguacate aguila ajedrez ajo alambre alba albahaca ' +
      'alcachofa alce alero alfombra algodon alma almendra almohada alondra alpaca altar amapola amatista ambar ancho ancla ' +
      'anemona anillo anis antena anzuelo arado arandano arbol arcilla arcoiris ardilla arena armadillo armario aroma arpa ' +
      'arrecife arroyo atlas atun aurora avellana avena avion azafran azucar azulejo bahia bailarin balcon ballena bambu ' +
      'banco bandera banquete barco barniz barquillo barril bastion baul bellota berenjena bisagra bisonte bitacora bizcocho ' +
      'bodega borrador bosque botella brisa brujula bruma bufanda buho burbuja buzon caballo cabaña cabra cacao cacatua ' +
      'cachorro cactus cadena cafe cafetal caiman calabaza calcetin caldo calle camaleon camello camino campana campanario ' +
      'canario canasta candado candelabro canela cangrejo canoa cantera capilla capullo caracol caramelo carbon carpa carreta ' +
      'carruaje carrusel carton cascada casco castaña castillo castor catedral cebolla cebra cedro ceramica cereal cereza ' +
      'cerezo cerro cesta chaleco chimenea chocolate cielo cigarra cine cinta ciruela cisne claridad clavel clavija cobija ' +
      'cobre cocina coco cohete colibri colina collar colmena columpio cometa compas concha conejo copa coral corazon cordero ' +
      'cordillera corona corral cosecha cristal cuaderno cuarteto cuarzo cubo cuchara cuerda cuervo cueva cumbre cuna dalia ' +
      'damasco dedal delfin desierto diamante diente dinamo duende duna duraznero durazno eclipse eje elefante embudo ' +
      'empanada encina enebro ensenada erizo escalera escarcha escudo espejo espiga espiral esponja establo estanque estrella ' +
      'estuario faisan faro farol farola fiesta flamenco flauta foca fogata fogon frambuesa fresa fresal fresno fruta fuente ' +
      'gacela gaita galaxia galleta gallo ganso garbanzo gardenia garza gato gaviota girasol globo goleta golondrina gondola ' +
      'gorila gorrion granada granito granizo granja grillo grulla guante guayaba guisante guitarra hada halcon hamaca harina ' +
      'helecho hielo higo hoguera hojaldre hongo horizonte hormiga horno huerto huevo huracan iglesia iguana iman isla jabali ' +
      'jabon jaguar jardin jarra jazmin jengibre jirafa jugo juguete kiwi koala ladrillo lagarto lago laguna lampara lana ' +
      'lapiz laurel lava leche lechuza lente lenteja leon libelula libro lima limon lince linterna lirio llama llanura llave ' +
      'lluvia lobo loro lucerna luciernaga luna madera madreselva magnolia maiz manantial mandarina mango manzana mapa ' +
      'mapache mar marea marfil marinero mariposa marmol mascara medallon medusa mejillon melon mermelada mesa miel mimbre ' +
      'mirador mirlo mochila molino molusco montaña mora mosaico mostaza muelle muralla murcielago museo naranja naranjo ' +
      'nectar nenufar nido niebla nogal nogalera nube nuez nutria oasis oceano olivo onda oregano orilla oro orquidea oso ' +
      'ostra otoño oveja paella pajarera pajaro palmera paloma pan pandereta pantano pantera papaya papel paraguas parasol ' +
      'parque pasto patio pato pavo pedal pelicano pelota penacho pepino pera perejil pergamino perla petalo piano picaflor ' +
      'pimienta pinguino pino pintura pirata pistacho pizarra piña planeta plata platanal platano playa pluma pomelo pozo ' +
      'pradera prisma puente puerto pulpo puma queso quetzal quinoa rabano radar rama rambla rana rayo refugio regadera ' +
      'relampago reloj remo remolino retama rio roble roca rocio romero rosa rubi ruta sabana sal salmon sandalia sandia ' +
      'sardina sauce selva semilla sendero serpentina sierra silla sirena sol sombrero sonata taller tamarindo tambor ' +
      'tamboril tapiz taza teja tejado telar tiburon tigre tinta toalla tomate tomillo topo tormenta torre tortuga trapecio ' +
      'trebol trigo trineo trompeta trueno tucan tulipan tunel turquesa urraca uva vainilla valle vela velero veleta ventana ' +
      'verano vereda vicuña viento violeta violin viñedo volcan yate yegua yuca yunque zafiro zampoña zanahoria zarzamora ' +
      'zorro ',
  ),
});

export const wordsOf = (locale = 'en') => VAULT_WORDS[locale] || VAULT_WORDS.en;
