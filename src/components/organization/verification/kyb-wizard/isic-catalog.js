/**
 * ISIC Rev. 4 (UN) at section and division level, with English, Spanish and Chinese labels and search keywords.
 * The stored code is the section letter plus the division digits (e.g. `G47`), which Veripass maps to the
 * local system of each country pack (NAICS, CIIU).
 */
export const ISIC_SECTIONS = [
  {
    code: 'A',
    en: 'Agriculture, forestry and fishing',
    es: 'Agricultura, ganadería, silvicultura y pesca',
    zh: '农业、林业和渔业',
  },
  { code: 'B', en: 'Mining and quarrying', es: 'Explotación de minas y canteras', zh: '采矿和采石' },
  { code: 'C', en: 'Manufacturing', es: 'Industrias manufactureras', zh: '制造业' },
  {
    code: 'D',
    en: 'Electricity, gas, steam and air conditioning supply',
    es: 'Suministro de electricidad, gas, vapor y aire acondicionado',
    zh: '电力、燃气、蒸汽和空调供应',
  },
  {
    code: 'E',
    en: 'Water supply, sewerage and waste management',
    es: 'Agua, alcantarillado y gestión de desechos',
    zh: '供水、污水处理和废物管理',
  },
  { code: 'F', en: 'Construction', es: 'Construcción', zh: '建筑业' },
  { code: 'G', en: 'Wholesale and retail trade', es: 'Comercio al por mayor y al por menor', zh: '批发和零售业' },
  { code: 'H', en: 'Transportation and storage', es: 'Transporte y almacenamiento', zh: '运输和仓储' },
  { code: 'I', en: 'Accommodation and food services', es: 'Alojamiento y servicios de comida', zh: '住宿和餐饮服务' },
  { code: 'J', en: 'Information and communication', es: 'Información y comunicaciones', zh: '信息和通信' },
  { code: 'K', en: 'Financial and insurance activities', es: 'Actividades financieras y de seguros', zh: '金融和保险活动' },
  { code: 'L', en: 'Real estate activities', es: 'Actividades inmobiliarias', zh: '房地产活动' },
  {
    code: 'M',
    en: 'Professional, scientific and technical activities',
    es: 'Actividades profesionales, científicas y técnicas',
    zh: '专业、科学和技术活动',
  },
  { code: 'N', en: 'Administrative and support services', es: 'Servicios administrativos y de apoyo', zh: '行政和支持服务' },
  { code: 'O', en: 'Public administration and defence', es: 'Administración pública y defensa', zh: '公共管理和国防' },
  { code: 'P', en: 'Education', es: 'Educación', zh: '教育' },
  { code: 'Q', en: 'Human health and social work', es: 'Salud humana y asistencia social', zh: '人体健康和社会工作' },
  {
    code: 'R',
    en: 'Arts, entertainment and recreation',
    es: 'Actividades artísticas, de entretenimiento y recreación',
    zh: '艺术、娱乐和休闲',
  },
  { code: 'S', en: 'Other service activities', es: 'Otras actividades de servicios', zh: '其他服务活动' },
  {
    code: 'T',
    en: 'Activities of households as employers',
    es: 'Actividades de los hogares como empleadores',
    zh: '家庭作为雇主的活动',
  },
  { code: 'U', en: 'Extraterritorial organizations', es: 'Organizaciones extraterritoriales', zh: '域外组织' },
];

const division = (section, digits, en, es, zh, keywords = '') => ({
  section,
  digits,
  code: `${section}${digits}`,
  en,
  es,
  zh,
  keywords,
});

export const ISIC_DIVISIONS = [
  division(
    'A',
    '01',
    'Crop and animal production',
    'Agricultura y ganadería',
    '种植和畜牧业',
    'farm crops cattle coffee flowers finca cultivo cafe flores ganado',
  ),
  division('A', '02', 'Forestry and logging', 'Silvicultura y extracción de madera', '林业和伐木', 'wood timber madera bosque'),
  division('A', '03', 'Fishing and aquaculture', 'Pesca y acuicultura', '渔业和水产养殖', 'fish shrimp pescado camaron'),
  division('B', '05', 'Mining of coal and lignite', 'Extracción de carbón', '煤炭和褐煤开采', 'coal carbon'),
  division(
    'B',
    '06',
    'Extraction of crude petroleum and natural gas',
    'Extracción de petróleo y gas natural',
    '原油和天然气开采',
    'oil gas petroleo',
  ),
  division('B', '07', 'Mining of metal ores', 'Extracción de minerales metalíferos', '金属矿开采', 'gold silver oro plata'),
  division('B', '08', 'Other mining and quarrying', 'Otras minas y canteras', '其他采矿和采石', 'stone sand piedra arena'),
  division('B', '09', 'Mining support services', 'Servicios de apoyo a la minería', '采矿支持服务'),
  division('C', '10', 'Food products', 'Productos alimenticios', '食品制造', 'bakery food factory panaderia alimentos'),
  division('C', '11', 'Beverages', 'Bebidas', '饮料制造', 'drinks brewery cerveza bebidas'),
  division('C', '12', 'Tobacco products', 'Productos de tabaco', '烟草制品'),
  division('C', '13', 'Textiles', 'Productos textiles', '纺织品', 'fabric tela'),
  division('C', '14', 'Wearing apparel', 'Prendas de vestir', '服装', 'clothing fashion ropa confeccion moda'),
  division('C', '15', 'Leather and footwear', 'Cuero y calzado', '皮革和鞋类', 'shoes zapatos'),
  division('C', '16', 'Wood products, except furniture', 'Productos de madera, excepto muebles', '木制品（家具除外）'),
  division('C', '17', 'Paper and paper products', 'Papel y productos de papel', '纸和纸制品'),
  division(
    'C',
    '18',
    'Printing and reproduction of recorded media',
    'Impresión y reproducción de grabaciones',
    '印刷和记录媒介复制',
    'print imprenta',
  ),
  division(
    'C',
    '19',
    'Coke and refined petroleum products',
    'Coque y productos de la refinación del petróleo',
    '焦炭和精炼石油产品',
  ),
  division(
    'C',
    '20',
    'Chemicals and chemical products',
    'Sustancias y productos químicos',
    '化学品和化学制品',
    'cosmetics cosmeticos',
  ),
  division('C', '21', 'Pharmaceutical products', 'Productos farmacéuticos', '医药产品', 'medicine medicamentos'),
  division('C', '22', 'Rubber and plastics products', 'Productos de caucho y plástico', '橡胶和塑料制品'),
  division(
    'C',
    '23',
    'Other non-metallic mineral products',
    'Otros productos minerales no metálicos',
    '其他非金属矿物制品',
    'glass cement vidrio cemento',
  ),
  division('C', '24', 'Basic metals', 'Metalurgia básica', '基本金属', 'steel acero'),
  division('C', '25', 'Fabricated metal products', 'Productos elaborados de metal', '金属制品'),
  division(
    'C',
    '26',
    'Computer, electronic and optical products',
    'Productos informáticos, electrónicos y ópticos',
    '计算机、电子和光学产品',
    'electronics hardware electronica',
  ),
  division('C', '27', 'Electrical equipment', 'Equipo eléctrico', '电气设备'),
  division('C', '28', 'Machinery and equipment', 'Maquinaria y equipo', '机械和设备'),
  division('C', '29', 'Motor vehicles and trailers', 'Vehículos automotores y remolques', '汽车和挂车'),
  division('C', '30', 'Other transport equipment', 'Otro equipo de transporte', '其他运输设备'),
  division('C', '31', 'Furniture', 'Muebles', '家具', 'muebles carpinteria'),
  division('C', '32', 'Other manufacturing', 'Otras industrias manufactureras', '其他制造业', 'jewelry toys joyeria juguetes'),
  division('C', '33', 'Repair and installation of machinery', 'Reparación e instalación de maquinaria', '机械的修理和安装'),
  division(
    'D',
    '35',
    'Electricity, gas, steam and air conditioning supply',
    'Suministro de electricidad, gas, vapor y aire acondicionado',
    '电力、燃气、蒸汽和空调供应',
    'energy solar energia',
  ),
  division(
    'E',
    '36',
    'Water collection, treatment and supply',
    'Captación, tratamiento y distribución de agua',
    '水的收集、处理和供应',
  ),
  division('E', '37', 'Sewerage', 'Alcantarillado', '污水处理'),
  division(
    'E',
    '38',
    'Waste collection, treatment and recovery',
    'Recolección y tratamiento de desechos; reciclaje',
    '废物收集、处理和回收',
    'recycling reciclaje basura',
  ),
  division(
    'E',
    '39',
    'Remediation and other waste management',
    'Saneamiento y otros servicios de gestión de desechos',
    '污染治理和其他废物管理',
  ),
  division('F', '41', 'Construction of buildings', 'Construcción de edificios', '房屋建筑', 'builder constructora vivienda'),
  division('F', '42', 'Civil engineering', 'Obras de ingeniería civil', '土木工程', 'roads vias'),
  division(
    'F',
    '43',
    'Specialized construction activities',
    'Actividades especializadas de construcción',
    '专业建筑活动',
    'plumbing electrician plomeria electricista remodelacion',
  ),
  division(
    'G',
    '45',
    'Trade and repair of motor vehicles',
    'Comercio y reparación de vehículos',
    '汽车销售和修理',
    'car dealer garage taller concesionario',
  ),
  division('G', '46', 'Wholesale trade', 'Comercio al por mayor', '批发贸易', 'distributor distribuidora mayorista'),
  division('G', '47', 'Retail trade', 'Comercio al por menor', '零售贸易', 'store shop ecommerce tienda almacen minimercado'),
  division('H', '49', 'Land transport', 'Transporte terrestre', '陆路运输', 'trucking taxi camiones'),
  division('H', '50', 'Water transport', 'Transporte acuático', '水路运输'),
  division('H', '51', 'Air transport', 'Transporte aéreo', '航空运输', 'airline aerolinea'),
  division(
    'H',
    '52',
    'Warehousing and transport support',
    'Almacenamiento y actividades de apoyo al transporte',
    '仓储和运输支持',
    'logistics bodega logistica',
  ),
  division('H', '53', 'Postal and courier activities', 'Correo y mensajería', '邮政和快递', 'delivery mensajeria domicilios'),
  division('I', '55', 'Accommodation', 'Alojamiento', '住宿', 'hotel hostel hostal'),
  division(
    'I',
    '56',
    'Food and beverage service activities',
    'Servicios de comida y bebida',
    '餐饮服务',
    'restaurant cafe bar restaurante cafeteria',
  ),
  division('J', '58', 'Publishing activities', 'Actividades de edición', '出版', 'software publishing editorial'),
  division(
    'J',
    '59',
    'Film, video, TV and music production',
    'Producción de cine, video, televisión y música',
    '电影、视频、电视和音乐制作',
  ),
  division('J', '60', 'Programming and broadcasting', 'Programación y transmisión', '节目编排和广播', 'radio television'),
  division('J', '61', 'Telecommunications', 'Telecomunicaciones', '电信', 'internet provider'),
  division(
    'J',
    '62',
    'Computer programming and consultancy',
    'Desarrollo de software y consultoría informática',
    '软件开发和信息技术咨询',
    'software saas it technology tecnologia desarrollo',
  ),
  division(
    'J',
    '63',
    'Information service activities',
    'Actividades de servicios de información',
    '信息服务',
    'data hosting datos',
  ),
  division(
    'K',
    '64',
    'Financial services, except insurance',
    'Servicios financieros, excepto seguros',
    '金融服务（保险除外）',
    'bank fintech lending banco credito',
  ),
  division('K', '65', 'Insurance and pension funding', 'Seguros y fondos de pensiones', '保险和养老金', 'insurance seguros'),
  division(
    'K',
    '66',
    'Activities auxiliary to financial services',
    'Actividades auxiliares de servicios financieros',
    '金融辅助活动',
    'broker exchange corredor cambios',
  ),
  division('L', '68', 'Real estate activities', 'Actividades inmobiliarias', '房地产活动', 'rent property arriendo inmobiliaria'),
  division(
    'M',
    '69',
    'Legal and accounting activities',
    'Actividades jurídicas y de contabilidad',
    '法律和会计活动',
    'law accountant abogado contador',
  ),
  division(
    'M',
    '70',
    'Head offices and management consultancy',
    'Oficinas principales y consultoría de gestión',
    '总部和管理咨询',
    'consulting consultoria holding',
  ),
  division('M', '71', 'Architecture and engineering', 'Arquitectura e ingeniería', '建筑设计和工程', 'architect arquitecto'),
  division(
    'M',
    '72',
    'Scientific research and development',
    'Investigación científica y desarrollo',
    '科学研究和开发',
    'research investigacion',
  ),
  division(
    'M',
    '73',
    'Advertising and market research',
    'Publicidad y estudios de mercado',
    '广告和市场调研',
    'marketing agency agencia',
  ),
  division(
    'M',
    '74',
    'Other professional and technical activities',
    'Otras actividades profesionales y técnicas',
    '其他专业和技术活动',
    'design photography diseno fotografia',
  ),
  division('M', '75', 'Veterinary activities', 'Actividades veterinarias', '兽医活动', 'vet veterinaria'),
  division('N', '77', 'Rental and leasing', 'Alquiler y arrendamiento', '租赁', 'rental alquiler'),
  division('N', '78', 'Employment activities', 'Actividades de empleo', '就业服务', 'staffing recruiting temporal'),
  division(
    'N',
    '79',
    'Travel agencies and tour operators',
    'Agencias de viajes y operadores turísticos',
    '旅行社和旅游经营',
    'travel tourism turismo viajes',
  ),
  division('N', '80', 'Security and investigation', 'Seguridad e investigación', '安保和调查', 'security vigilancia'),
  division(
    'N',
    '81',
    'Services to buildings and landscaping',
    'Servicios a edificios y paisajismo',
    '楼宇服务和园林绿化',
    'cleaning aseo limpieza',
  ),
  division(
    'N',
    '82',
    'Office support and other business support',
    'Apoyo administrativo y otros servicios a empresas',
    '办公支持和其他商务支持',
    'call center bpo',
  ),
  division(
    'O',
    '84',
    'Public administration and defence',
    'Administración pública y defensa',
    '公共管理和国防',
    'government gobierno',
  ),
  division('P', '85', 'Education', 'Educación', '教育', 'school academy colegio academia universidad'),
  division(
    'Q',
    '86',
    'Human health activities',
    'Actividades de atención de la salud',
    '医疗卫生活动',
    'clinic doctor dentist clinica medico odontologia',
  ),
  division('Q', '87', 'Residential care activities', 'Atención residencial', '住宿护理', 'nursing home hogar geriatrico'),
  division(
    'Q',
    '88',
    'Social work without accommodation',
    'Asistencia social sin alojamiento',
    '不提供住宿的社会工作',
    'ngo fundacion',
  ),
  division(
    'R',
    '90',
    'Creative, arts and entertainment',
    'Actividades creativas, artísticas y de entretenimiento',
    '创作、艺术和娱乐',
    'music theater musica teatro',
  ),
  division('R', '91', 'Libraries, archives, museums', 'Bibliotecas, archivos y museos', '图书馆、档案馆和博物馆'),
  division('R', '92', 'Gambling and betting', 'Juegos de azar y apuestas', '博彩', 'casino apuestas'),
  division(
    'R',
    '93',
    'Sports, amusement and recreation',
    'Deportes, diversión y recreación',
    '体育、娱乐和休闲',
    'gym sports gimnasio deportes',
  ),
  division(
    'S',
    '94',
    'Membership organizations',
    'Asociaciones y organizaciones de afiliados',
    '会员组织',
    'association union asociacion sindicato iglesia',
  ),
  division(
    'S',
    '95',
    'Repair of computers and household goods',
    'Reparación de computadores y enseres domésticos',
    '计算机和家用物品修理',
    'repair reparacion celulares',
  ),
  division(
    'S',
    '96',
    'Other personal service activities',
    'Otros servicios personales',
    '其他个人服务',
    'salon laundry beauty peluqueria lavanderia belleza',
  ),
  division(
    'T',
    '97',
    'Households as employers of domestic staff',
    'Hogares como empleadores de personal doméstico',
    '雇用家政人员的家庭',
  ),
  division('T', '98', 'Households producing for own use', 'Hogares que producen para uso propio', '自给性生产的家庭'),
  division(
    'U',
    '99',
    'Extraterritorial organizations and bodies',
    'Organizaciones y órganos extraterritoriales',
    '域外组织和机构',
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
    haystack: normalizeSearchText(
      [item.code, item.digits, item.en, item.es, item.zh, item.keywords, section?.en, section?.es, section?.zh].join(' '),
    ),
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
