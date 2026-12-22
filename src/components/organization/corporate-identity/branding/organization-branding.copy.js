import { merge } from '../../../auth/access/shared/access.copy.js';

/**
 * The texts of the branding of an organization, in English, Spanish and Chinese. A host changes any of
 * them through `labels`, with the same keys.
 */
export const ORGANIZATION_BRANDING_COPY = Object.freeze({
  en: {
    title: 'Institutional Branding',
    editingMode: 'Editing Mode',
    cancelEditing: 'Cancel editing',
    editBranding: 'Edit branding',
    finishEditsFirst: 'Save or cancel current edits first',
    officialPalette: 'Official Palette',
    primaryLogo: 'Primary Logo',
    coverStyle: 'Cover Style',
    organization: 'ORGANIZATION',
    primary: 'Primary',
    accent: 'Accent',
    surface: 'Surface',
    deepPurple: 'Deep Purple',
    mutedTeal: 'Muted Teal',
    lightGray: 'Light Gray',
    logoUrl: 'Logo URL',
    coverUrl: 'Cover Image URL',
    cancel: 'Cancel',
    saving: 'Saving...',
    save: 'Save changes',
  },
  es: {
    title: 'Identidad institucional',
    editingMode: 'Editando',
    cancelEditing: 'Cancelar la edición',
    editBranding: 'Editar la identidad',
    finishEditsFirst: 'Primero guarda o cancela lo que estás editando',
    officialPalette: 'Paleta oficial',
    primaryLogo: 'Logo principal',
    coverStyle: 'Portada',
    organization: 'ORGANIZACIÓN',
    primary: 'Principal',
    accent: 'Acento',
    surface: 'Superficie',
    deepPurple: 'Morado profundo',
    mutedTeal: 'Verde azulado',
    lightGray: 'Gris claro',
    logoUrl: 'URL del logo',
    coverUrl: 'URL de la imagen de portada',
    cancel: 'Cancelar',
    saving: 'Guardando...',
    save: 'Guardar cambios',
  },
  zh: {
    title: '机构品牌',
    editingMode: '编辑中',
    cancelEditing: '取消编辑',
    editBranding: '编辑品牌',
    finishEditsFirst: '请先保存或取消当前的编辑',
    officialPalette: '官方配色',
    primaryLogo: '主标志',
    coverStyle: '封面',
    organization: '组织',
    primary: '主色',
    accent: '强调色',
    surface: '底色',
    deepPurple: '深紫色',
    mutedTeal: '灰青色',
    lightGray: '浅灰色',
    logoUrl: '标志网址',
    coverUrl: '封面图片网址',
    cancel: '取消',
    saving: '正在保存...',
    save: '保存更改',
  },
});

/** The texts of a locale with the labels of a host on top. An unknown locale falls back to its language, then to English. */
export function organizationBrandingCopyOf({ locale = 'en', labels = null } = {}) {
  const language = String(locale || 'en').toLowerCase();
  const base =
    ORGANIZATION_BRANDING_COPY[language] || ORGANIZATION_BRANDING_COPY[language.slice(0, 2)] || ORGANIZATION_BRANDING_COPY.en;

  return merge(base, labels);
}
