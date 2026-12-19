import { draftFromCase, previewLevel, packOf } from '@components/organization/verification/kyb-wizard/kyb-wizard.helpers';

/** The two country packs as Veripass serves them (labels in English and Spanish). */
export const MOCK_COUNTRY_PACKS = [
  {
    country_code: 'US',
    currency_code: 'USD',
    tax_id: {
      type: 'EIN',
      label: { en: 'EIN (Employer Identification Number)', es: 'EIN (número de identificación del empleador)' },
      placeholder: '12-3456789',
      hint: {
        en: 'The 9-digit number the IRS assigned to your business.',
        es: 'El número de 9 dígitos que el IRS asignó a tu empresa.',
      },
    },
    legal_forms: [
      { code: 'llc', label: { en: 'LLC', es: 'LLC (sociedad de responsabilidad limitada)' } },
      { code: 'c_corp', label: { en: 'C corporation', es: 'Corporación C' } },
      { code: 's_corp', label: { en: 'S corporation', es: 'Corporación S' } },
      { code: 'partnership', label: { en: 'Partnership', es: 'Sociedad colectiva (partnership)' } },
      { code: 'sole_proprietorship', label: { en: 'Sole proprietorship', es: 'Empresa unipersonal' } },
      { code: 'nonprofit', label: { en: 'Nonprofit', es: 'Organización sin ánimo de lucro' } },
    ],
    documents: [
      {
        kind: 'incorporation',
        label: {
          en: 'Certificate of incorporation or good standing',
          es: 'Certificado de constitución o de vigencia (good standing)',
        },
        hint: {
          en: 'Issued by the Secretary of State where the business was formed.',
          es: 'Lo emite la Secretaría de Estado del estado donde se constituyó la empresa.',
        },
      },
      {
        kind: 'tax_registration',
        label: { en: 'IRS letter with your EIN (CP 575 or 147C)', es: 'Carta del IRS con tu EIN (CP 575 o 147C)' },
        hint: { en: 'The letter the IRS sent when it assigned the EIN.', es: 'La carta que envió el IRS al asignar el EIN.' },
      },
      {
        kind: 'representative_id',
        label: { en: "Legal representative's ID", es: 'Documento de identidad del representante legal' },
        hint: { en: "Driver's license, state ID or passport.", es: 'Licencia de conducción, ID estatal o pasaporte.' },
      },
    ],
    activity_local: 'NAICS',
    ubo_threshold_percent: 25,
  },
  {
    country_code: 'CO',
    currency_code: 'COP',
    tax_id: {
      type: 'NIT',
      label: { en: 'NIT (tax ID with check digit)', es: 'NIT (con dígito de verificación)' },
      placeholder: '900123456-7',
      hint: {
        en: 'Your NIT as it appears on the RUT, including the check digit after the dash.',
        es: 'Tu NIT tal como aparece en el RUT, con el dígito de verificación después del guion.',
      },
    },
    legal_forms: [
      { code: 'sas', label: { en: 'S.A.S.', es: 'S.A.S. (sociedad por acciones simplificada)' } },
      { code: 'ltda', label: { en: 'Ltda.', es: 'Ltda. (sociedad limitada)' } },
      { code: 'sa', label: { en: 'S.A.', es: 'S.A. (sociedad anónima)' } },
      { code: 'merchant', label: { en: 'Registered individual merchant', es: 'Persona natural comerciante' } },
      { code: 'esal', label: { en: 'Nonprofit (ESAL)', es: 'Entidad sin ánimo de lucro (ESAL)' } },
      { code: 'informal', label: { en: 'Informal business (not registered)', es: 'Negocio informal (sin registro)' } },
    ],
    documents: [
      {
        kind: 'incorporation',
        label: {
          en: 'Certificate of existence and legal representation',
          es: 'Certificado de existencia y representación legal',
        },
        hint: {
          en: 'From the Chamber of Commerce, issued within the last 30 days.',
          es: 'Lo expide la Cámara de Comercio; debe tener menos de 30 días.',
        },
      },
      {
        kind: 'tax_registration',
        label: { en: 'RUT', es: 'RUT' },
        hint: { en: 'Your tax registration from the DIAN.', es: 'Tu Registro Único Tributario de la DIAN.' },
      },
      {
        kind: 'representative_id',
        label: { en: "Legal representative's ID", es: 'Documento de identidad del representante legal' },
        hint: { en: 'Citizenship card, foreigner ID or passport.', es: 'Cédula de ciudadanía, de extranjería o pasaporte.' },
      },
    ],
    activity_local: 'CIIU',
    ubo_threshold_percent: 5,
  },
];

const level = (name) => ({ name });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Where each step's data lives in the case Veripass returns. */
const applyStep = (verificationCase, step, data) => {
  const company = { ...verificationCase.company };

  if (step === 'company') {
    return { ...verificationCase, company: { ...company, legal_name: data.legal_name, tax_id: data.tax_id } };
  }

  if (step === 'location') {
    return {
      ...verificationCase,
      country_code: data.country_code,
      company: {
        ...company,
        country_code: data.country_code,
        address: data.address,
        phone: data.phone,
        email: data.email,
        website: data.website,
      },
    };
  }

  if (step === 'activity') {
    return { ...verificationCase, company: { ...company, ...data } };
  }

  if (step === 'representative') {
    const { funds_origin, monthly_volume, ...representative } = data;
    return { ...verificationCase, representative, declarations: { funds_origin, monthly_volume } };
  }

  if (step === 'owners') {
    return { ...verificationCase, owners: data.owners };
  }

  return { ...verificationCase, documents: data.documents };
};

/**
 * An in-memory stand-in for `IdentityVerificationService`: the same methods and envelopes, the case kept in memory and
 * the level decided with the same rules the wizard previews. `log` receives every call (for the Actions panel).
 */
export const createMockKybServices = ({ initialCase = {}, latency = 350, failLoad = false, log = () => {} } = {}) => {
  let verificationCase = {
    id: 'idverif-demo',
    organization_id: 'org-demo',
    steps: {
      company: 'pending',
      location: 'pending',
      activity: 'pending',
      representative: 'pending',
      owners: 'pending',
      documents: 'pending',
    },
    company: {},
    representative: {},
    declarations: {},
    owners: [],
    documents: [],
    checks: [],
    level: level('unverified'),
    case_status: level('draft'),
    ...initialCase,
  };
  let fileSequence = 1;

  const verification = {
    async getCountryPacks() {
      await wait(latency);
      log('getCountryPacks');
      return failLoad
        ? { success: false, message: 'Network error', result: null }
        : { success: true, result: MOCK_COUNTRY_PACKS };
    },
    async getCurrent(args) {
      await wait(latency);
      log('getCurrent', args);
      return { success: true, result: verificationCase };
    },
    async saveStep({ step, data, skipped }) {
      await wait(latency);
      log('saveStep', { step, data, skipped });
      verificationCase = {
        ...applyStep(verificationCase, step, data),
        steps: { ...verificationCase.steps, [step]: skipped ? 'skipped' : 'done' },
        case_status: level('draft'),
      };
      return { success: true, result: verificationCase };
    },
    async uploadDocument({ file, kind }) {
      await wait(latency * 3);
      log('uploadDocument', { kind, name: file?.name, size: file?.size });
      fileSequence += 1;
      return { success: true, result: { id: `file-${fileSequence}`, filename: file?.name || `${kind}.pdf` } };
    },
    async submit(args) {
      await wait(latency * 2);
      log('submit', args);
      const draft = draftFromCase({ verificationCase });
      const pack = packOf(MOCK_COUNTRY_PACKS, draft.location.country_code);
      const preview = previewLevel({ draft, pack });
      const failing = [...preview.basicMissing, ...preview.verifiedMissing].map((item) => ({ ...item, ok: false }));
      const decided = preview.level;

      verificationCase = {
        ...verificationCase,
        level: level(decided),
        case_status: level(decided === 'verified' ? 'verified' : decided === 'basic' ? 'submitted' : 'needs_more'),
        checks: [{ code: 'legal_name_present', ok: true, step: 'company' }, ...failing],
      };
      return { success: true, result: verificationCase };
    },
  };

  return { verification };
};

export const MOCK_SIGNED_IN_USER_US = { payload: { id: 'usr-us', profile: { first_name: 'Jordan', last_name: 'Reyes' } } };
export const MOCK_SIGNED_IN_USER_CO = { payload: { id: 'usr-co', profile: { first_name: 'Valentina', last_name: 'Ospina' } } };

/** A Colombian informal business with the basic data done and documents left for later. */
export const MOCK_CASE_CO_INFORMAL_SKIPPED = {
  country_code: 'CO',
  steps: { company: 'done', location: 'done', activity: 'done', representative: 'done', owners: 'skipped', documents: 'skipped' },
  company: {
    legal_name: 'Arepas Doña Rosa',
    tax_id: '',
    country_code: 'CO',
    address: { line1: 'Calle 45 # 12-30', city: 'Medellín', region: 'Antioquia', postal_code: '' },
    phone: {
      country: { iso_code: 'CO', dial_code: '+57', name: 'Colombia' },
      phone_number: '3001234567',
      international_phone_number: '+573001234567',
    },
    website: '',
    isic_code: 'I56',
    legal_form: 'informal',
    size: '2-10',
  },
  representative: { first_name: 'Rosa', last_name: 'Gómez', document_type: 'CC', document_number: '43567890', role: 'Dueña' },
  declarations: { funds_origin: 'operations', monthly_volume: 'cop_0' },
  level: { name: 'basic' },
  case_status: { name: 'submitted' },
};

/** A US company with everything except the IRS letter: one upload away from verified. */
export const MOCK_CASE_US_ALMOST_VERIFIED = {
  country_code: 'US',
  steps: { company: 'done', location: 'done', activity: 'done', representative: 'done', owners: 'done', documents: 'done' },
  company: {
    legal_name: 'Northwind Analytics, LLC',
    tax_id: '12-3456789',
    country_code: 'US',
    address: { line1: '350 Fifth Avenue, Suite 400', city: 'New York', region: 'NY', postal_code: '10118' },
    phone: null,
    website: 'https://northwind.example',
    isic_code: 'J62',
    legal_form: 'llc',
    incorporated_on: '2019-03-14',
    size: '11-50',
  },
  representative: {
    first_name: 'Jordan',
    last_name: 'Reyes',
    document_type: 'DL',
    document_number: 'D1234567',
    role: 'CEO / General manager',
  },
  declarations: { funds_origin: 'operations', monthly_volume: 'usd_1' },
  owners: [
    { first_name: 'Jordan', last_name: 'Reyes', document_type: 'DL', document_number: 'D1234567', percentage: 60 },
    { first_name: 'Avery', last_name: 'Chen', document_type: 'PA', document_number: 'P9876543', percentage: 40 },
  ],
  documents: [
    { kind: 'incorporation', file_id: 'file-a', file_name: 'certificate-of-good-standing.pdf', country_code: 'US' },
    { kind: 'representative_id', file_id: 'file-b', file_name: 'drivers-license.jpg', country_code: 'US' },
  ],
  level: { name: 'basic' },
  case_status: { name: 'submitted' },
};

/** The same US company with shares that add up to more than the whole. */
export const MOCK_CASE_US_OWNERS_OVER = {
  ...MOCK_CASE_US_ALMOST_VERIFIED,
  owners: [
    { first_name: 'Jordan', last_name: 'Reyes', document_type: 'DL', document_number: 'D1234567', percentage: 60 },
    { first_name: 'Avery', last_name: 'Chen', document_type: 'PA', document_number: 'P9876543', percentage: 50 },
  ],
};

/** A Colombian business that lost its address: Veripass sends it back with what to fix. */
export const MOCK_CASE_CO_WITHOUT_ADDRESS = {
  ...MOCK_CASE_CO_INFORMAL_SKIPPED,
  company: { ...MOCK_CASE_CO_INFORMAL_SKIPPED.company, address: { line1: '', city: '', region: '', postal_code: '' } },
  level: { name: 'unverified' },
  case_status: { name: 'draft' },
};
