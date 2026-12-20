/**
 * Lets a test import a source file the bundler resolves: relative imports without an extension, as the
 * services write them. Registered with `module.register` by the tests that reach a service.
 */
const EXTENSIONS = ['.js', '/index.js'];

export async function resolve(specifier, context, nextResolve) {
  const isRelative = specifier.startsWith('./') || specifier.startsWith('../');

  if (!isRelative || /\.[cm]?jsx?$/.test(specifier)) {
    return nextResolve(specifier, context);
  }

  for (const extension of EXTENSIONS) {
    try {
      return await nextResolve(`${specifier}${extension}`, context);
    } catch (error) {
      if (error?.code !== 'ERR_MODULE_NOT_FOUND') {
        throw error;
      }
    }
  }

  return nextResolve(specifier, context);
}
