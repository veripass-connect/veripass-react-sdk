import TokenService from './token.service';
import { renewWith, RENEWAL } from './session-renewal';

const send = (refreshToken) => new TokenService({ settings: { session: false } }).refresh({ refresh_token: refreshToken });

/**
 * Renews the protected session of this browser against Veripass. See `renewWith` for the answer.
 * A host calls it when one of its own requests is refused because the access token ended.
 */
export const renewVeripassSession = () => renewWith({ send });

export { RENEWAL };
