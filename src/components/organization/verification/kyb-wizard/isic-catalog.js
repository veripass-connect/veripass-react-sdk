/**
 * ISIC Rev. 4 (UN) at section and division level, with English and Spanish labels and search keywords.
 * The stored code is the section letter plus the division digits (e.g. `G47`), which Veripass maps to the
 * local system of each country pack (NAICS, CIIU).
 */
export const ISIC_SECTIONS = [
  { code: 'A', en: 'Agriculture, forestry and fishing', es: 'Agricultura, ganadería, silvicultura y pesca' },
  { code: 'B', en: 'Mining and quarrying', es: 'Explotación de minas y canteras' },
  { code: 'C', en: 'Manufacturing', es: 'Industrias manufactureras' },
  {
    code: 'D',
    en: 'Electricity, gas, steam and air conditioning supply',
    es: 'Suministro de electricidad, gas, vapor y aire acondicionado',
  },
  { code: 'E', en: 'Water supply, sewerage and waste management', es: 'Agua, alcantarillado y gestión de desechos' },
  { code: 'F', en: 'Construction', es: 'Construcción' },
  { code: 'G', en: 'Wholesale and retail trade', es: 'Comercio al por mayor y al por menor' },
  { code: 'H', en: 'Transportation and storage', es: 'Transporte y almacenamiento' },
  { code: 'I', en: 'Accommodation and food services', es: 'Alojamiento y servicios de comida' },
  { code: 'J', en: 'Information and communication', es: 'Información y comunicaciones' },
  { code: 'K', en: 'Financial and insurance activities', es: 'Actividades financieras y de seguros' },
  { code: 'L', en: 'Real estate activities', es: 'Actividades inmobiliarias' },
  { code: 'M', en: 'Professional, scientific and technical activities', es: 'Actividades profesionales, científicas y técnicas' },
  { code: 'N', en: 'Administrative and support services', es: 'Servicios administrativos y de apoyo' },
  { code: 'O', en: 'Public administration and defence', es: 'Administración pública y defensa' },
  { code: 'P', en: 'Education', es: 'Educación' },
  { code: 'Q', en: 'Human health and social work', es: 'Salud humana y asistencia social' },
  { code: 'R', en: 'Arts, entertainment and recreation', es: 'Actividades artísticas, de entretenimiento y recreación' },
  { code: 'S', en: 'Other service activities', es: 'Otras actividades de servicios' },
  { code: 'T', en: 'Activities of households as employers', es: 'Actividades de los hogares como empleadores' },
  { code: 'U', en: 'Extraterritorial organizations', es: 'Organizaciones extraterritoriales' },
];

const division = (section, digits, en, es, keywords = '') => ({ section, digits, code: `${section}${digits}`, en, es, keywords });

export const ISIC_DIVISIONS = [
  division(
    'A',
    '01',
    'Crop and animal production',
    'Agricultura y ganadería',
    'farm crops cattle coffee flowers finca cultivo cafe flores ganado',
  ),
  division('A', '02', 'Forestry and logging', 'Silvicultura y extracción de madera', 'wood timber madera bosque'),
  division('A', '03', 'Fishing and aquaculture', 'Pesca y acuicultura', 'fish shrimp pescado camaron'),
  division('B', '05', 'Mining of coal and lignite', 'Extracción de carbón', 'coal carbon'),
  division(
    'B',
    '06',
    'Extraction of crude petroleum and natural gas',
    'Extracción de petróleo y gas natural',
    'oil gas petroleo',
  ),
  division('B', '07', 'Mining of metal ores', 'Extracción de minerales metalíferos', 'gold silver oro plata'),
  division('B', '08', 'Other mining and quarrying', 'Otras minas y canteras', 'stone sand piedra arena'),
  division('B', '09', 'Mining support services', 'Servicios de apoyo a la minería', ''),
  division('C', '10', 'Food products', 'Productos alimenticios', 'bakery food factory panaderia alimentos'),
  division('C', '11', 'Beverages', 'Bebidas', 'drinks brewery cerveza bebidas'),
  division('C', '12', 'Tobacco products', 'Productos de tabaco', ''),
  division('C', '13', 'Textiles', 'Productos textiles', 'fabric tela'),
  division('C', '14', 'Wearing apparel', 'Prendas de vestir', 'clothing fashion ropa confeccion moda'),
  division('C', '15', 'Leather and footwear', 'Cuero y calzado', 'shoes zapatos'),
  division('C', '16', 'Wood products, except furniture', 'Productos de madera, excepto muebles', ''),
  division('C', '17', 'Paper and paper products', 'Papel y productos de papel', ''),
  division('C', '18', 'Printing and reproduction of recorded media', 'Impresión y reproducción de grabaciones', 'print imprenta'),
  division('C', '19', 'Coke and refined petroleum products', 'Coque y productos de la refinación del petróleo', ''),
  division('C', '20', 'Chemicals and chemical products', 'Sustancias y productos químicos', 'cosmetics cosmeticos'),
  division('C', '21', 'Pharmaceutical products', 'Productos farmacéuticos', 'medicine medicamentos'),
  division('C', '22', 'Rubber and plastics products', 'Productos de caucho y plástico', ''),
  division(
    'C',
    '23',
    'Other non-metallic mineral products',
    'Otros productos minerales no metálicos',
    'glass cement vidrio cemento',
  ),
  division('C', '24', 'Basic metals', 'Metalurgia básica', 'steel acero'),
  division('C', '25', 'Fabricated metal products', 'Productos elaborados de metal', ''),
  division(
    'C',
    '26',
    'Computer, electronic and optical products',
    'Productos informáticos, electrónicos y ópticos',
    'electronics hardware electronica',
  ),
  division('C', '27', 'Electrical equipment', 'Equipo eléctrico', ''),
  division('C', '28', 'Machinery and equipment', 'Maquinaria y equipo', ''),
  division('C', '29', 'Motor vehicles and trailers', 'Vehículos automotores y remolques', ''),
  division('C', '30', 'Other transport equipment', 'Otro equipo de transporte', ''),
  division('C', '31', 'Furniture', 'Muebles', 'muebles carpinteria'),
  division('C', '32', 'Other manufacturing', 'Otras industrias manufactureras', 'jewelry toys joyeria juguetes'),
  division('C', '33', 'Repair and installation of machinery', 'Reparación e instalación de maquinaria', ''),
  division(
    'D',
    '35',
    'Electricity, gas, steam and air conditioning supply',
    'Suministro de electricidad, gas, vapor y aire acondicionado',
    'energy solar energia',
  ),
  division('E', '36', 'Water collection, treatment and supply', 'Captación, tratamiento y distribución de agua', ''),
  division('E', '37', 'Sewerage', 'Alcantarillado', ''),
  division(
    'E',
    '38',
    'Waste collection, treatment and recovery',
    'Recolección y tratamiento de desechos; reciclaje',
    'recycling reciclaje basura',
  ),
  division('E', '39', 'Remediation and other waste management', 'Saneamiento y otros servicios de gestión de desechos', ''),
  division('F', '41', 'Construction of buildings', 'Construcción de edificios', 'builder constructora vivienda'),
  division('F', '42', 'Civil engineering', 'Obras de ingeniería civil', 'roads vias'),
  division(
    'F',
    '43',
    'Specialized construction activities',
    'Actividades especializadas de construcción',
    'plumbing electrician plomeria electricista remodelacion',
  ),
  division(
    'G',
    '45',
    'Trade and repair of motor vehicles',
    'Comercio y reparación de vehículos',
    'car dealer garage taller concesionario',
  ),
  division('G', '46', 'Wholesale trade', 'Comercio al por mayor', 'distributor distribuidora mayorista'),
  division('G', '47', 'Retail trade', 'Comercio al por menor', 'store shop ecommerce tienda almacen minimercado'),
  division('H', '49', 'Land transport', 'Transporte terrestre', 'trucking taxi camiones'),
  division('H', '50', 'Water transport', 'Transporte acuático', ''),
  division('H', '51', 'Air transport', 'Transporte aéreo', 'airline aerolinea'),
  division(
    'H',
    '52',
    'Warehousing and transport support',
    'Almacenamiento y actividades de apoyo al transporte',
    'logistics bodega logistica',
  ),
  division('H', '53', 'Postal and courier activities', 'Correo y mensajería', 'delivery mensajeria domicilios'),
  division('I', '55', 'Accommodation', 'Alojamiento', 'hotel hostel hostal'),
  division(
    'I',
    '56',
    'Food and beverage service activities',
    'Servicios de comida y bebida',
    'restaurant cafe bar restaurante cafeteria',
  ),
  division('J', '58', 'Publishing activities', 'Actividades de edición', 'software publishing editorial'),
  division('J', '59', 'Film, video, TV and music production', 'Producción de cine, video, televisión y música', ''),
  division('J', '60', 'Programming and broadcasting', 'Programación y transmisión', 'radio television'),
  division('J', '61', 'Telecommunications', 'Telecomunicaciones', 'internet provider'),
  division(
    'J',
    '62',
    'Computer programming and consultancy',
    'Desarrollo de software y consultoría informática',
    'software saas it technology tecnologia desarrollo',
  ),
  division('J', '63', 'Information service activities', 'Actividades de servicios de información', 'data hosting datos'),
  division(
    'K',
    '64',
    'Financial services, except insurance',
    'Servicios financieros, excepto seguros',
    'bank fintech lending banco credito',
  ),
  division('K', '65', 'Insurance and pension funding', 'Seguros y fondos de pensiones', 'insurance seguros'),
  division(
    'K',
    '66',
    'Activities auxiliary to financial services',
    'Actividades auxiliares de servicios financieros',
    'broker exchange corredor cambios',
  ),
  division('L', '68', 'Real estate activities', 'Actividades inmobiliarias', 'rent property arriendo inmobiliaria'),
  division(
    'M',
    '69',
    'Legal and accounting activities',
    'Actividades jurídicas y de contabilidad',
    'law accountant abogado contador',
  ),
  division(
    'M',
    '70',
    'Head offices and management consultancy',
    'Oficinas principales y consultoría de gestión',
    'consulting consultoria holding',
  ),
  division('M', '71', 'Architecture and engineering', 'Arquitectura e ingeniería', 'architect arquitecto'),
  division('M', '72', 'Scientific research and development', 'Investigación científica y desarrollo', 'research investigacion'),
  division('M', '73', 'Advertising and market research', 'Publicidad y estudios de mercado', 'marketing agency agencia'),
  division(
    'M',
    '74',
    'Other professional and technical activities',
    'Otras actividades profesionales y técnicas',
    'design photography diseno fotografia',
  ),
  division('M', '75', 'Veterinary activities', 'Actividades veterinarias', 'vet veterinaria'),
  division('N', '77', 'Rental and leasing', 'Alquiler y arrendamiento', 'rental alquiler'),
  division('N', '78', 'Employment activities', 'Actividades de empleo', 'staffing recruiting temporal'),
  division(
    'N',
    '79',
    'Travel agencies and tour operators',
    'Agencias de viajes y operadores turísticos',
    'travel tourism turismo viajes',
  ),
  division('N', '80', 'Security and investigation', 'Seguridad e investigación', 'security vigilancia'),
  division('N', '81', 'Services to buildings and landscaping', 'Servicios a edificios y paisajismo', 'cleaning aseo limpieza'),
  division(
    'N',
    '82',
    'Office support and other business support',
    'Apoyo administrativo y otros servicios a empresas',
    'call center bpo',
  ),
  division('O', '84', 'Public administration and defence', 'Administración pública y defensa', 'government gobierno'),
  division('P', '85', 'Education', 'Educación', 'school academy colegio academia universidad'),
  division(
    'Q',
    '86',
    'Human health activities',
    'Actividades de atención de la salud',
    'clinic doctor dentist clinica medico odontologia',
  ),
  division('Q', '87', 'Residential care activities', 'Atención residencial', 'nursing home hogar geriatrico'),
  division('Q', '88', 'Social work without accommodation', 'Asistencia social sin alojamiento', 'ngo fundacion'),
  division(
    'R',
    '90',
    'Creative, arts and entertainment',
    'Actividades creativas, artísticas y de entretenimiento',
    'music theater musica teatro',
  ),
  division('R', '91', 'Libraries, archives, museums', 'Bibliotecas, archivos y museos', ''),
  division('R', '92', 'Gambling and betting', 'Juegos de azar y apuestas', 'casino apuestas'),
  division('R', '93', 'Sports, amusement and recreation', 'Deportes, diversión y recreación', 'gym sports gimnasio deportes'),
  division(
    'S',
    '94',
    'Membership organizations',
    'Asociaciones y organizaciones de afiliados',
    'association union asociacion sindicato iglesia',
  ),
  division(
    'S',
    '95',
    'Repair of computers and household goods',
    'Reparación de computadores y enseres domésticos',
    'repair reparacion celulares',
  ),
  division(
    'S',
    '96',
    'Other personal service activities',
    'Otros servicios personales',
    'salon laundry beauty peluqueria lavanderia belleza',
  ),
  division('T', '97', 'Households as employers of domestic staff', 'Hogares como empleadores de personal doméstico', ''),
  division('T', '98', 'Households producing for own use', 'Hogares que producen para uso propio', ''),
  division(
    'U',
    '99',
    'Extraterritorial organizations and bodies',
    'Organizaciones y órganos extraterritoriales',
    'embassy embajada',
  ),
];

export const normalizeSearchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const SEARCH_INDEX = ISIC_DIVISIONS.map((item) => {
  const section = ISIC_SECTIONS.find((candidate) => candidate.code === item.section);
  return {
    item,
    haystack: normalizeSearchText([item.code, item.digits, item.en, item.es, item.keywords, section?.en, section?.es].join(' ')),
  };
});

/** Divisions whose code, labels, section or keywords contain every word typed. */
const STOP_WORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'y',
  'e',
  'en',
  'para',
  'con',
  'un',
  'una',
  'of',
  'the',
  'and',
  'for',
  'a',
  'an',
  'in',
]);

/**
 * The divisions that match a free-text query. Filler words are ignored; when no division holds every word, the ones that
 * hold any of them are returned, so a natural description ("tienda de barrio") still finds its activity.
 */
export const searchIsicDivisions = (query) => {
  const words = normalizeSearchText(query)
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));
  if (!words.length) {
    return ISIC_DIVISIONS;
  }

  const every = SEARCH_INDEX.filter(({ haystack }) => words.every((word) => haystack.includes(word)));
  const found = every.length ? every : SEARCH_INDEX.filter(({ haystack }) => words.some((word) => haystack.includes(word)));
  return found.map(({ item }) => item);
};

/** The division or section of a stored code (`G47`, `G`), or null. */
export const findIsicEntry = (code) => {
  const normalized = String(code || '').toUpperCase();
  if (!normalized) {
    return null;
  }

  const exact = ISIC_DIVISIONS.find((item) => item.code === normalized);
  if (exact) {
    return exact;
  }

  const byDivision = ISIC_DIVISIONS.find((item) => normalized.startsWith(item.code));
  if (byDivision) {
    return byDivision;
  }

  const section = ISIC_SECTIONS.find((item) => item.code === normalized);
  return section ? { ...section, section: section.code, digits: '', keywords: '' } : null;
};

export const isicSectionOf = (code) =>
  ISIC_SECTIONS.find(
    (item) =>
      item.code ===
      String(code || '')
        .charAt(0)
        .toUpperCase(),
  ) || null;
