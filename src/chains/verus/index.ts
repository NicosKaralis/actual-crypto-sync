import type { Chain } from '../../types.ts';
import { decodeBase58Check } from '../base58check.ts';
import { insight } from './insight.ts';
import { verusRpc } from './rpc.ts';

// Base58check version bytes: `R...` addresses and `i...` VerusID addresses.
const R_ADDRESS = 60;
const I_ADDRESS = 102;

/**
 * Verus: VRSC on public addresses only. A shielded `zs1...` address keeps its
 * balance encrypted, so no public API can read it.
 */
export const verus: Chain = {
  id: 'verus',
  nativeSymbol: 'VRSC',
  supportsTokens: false,
  isValidAddress(address) {
    if (!/^[Ri][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(address)) {
      return false;
    }
    const payload = decodeBase58Check(address);
    return payload?.length === 21 && (payload[0] === R_ADDRESS || payload[0] === I_ADDRESS);
  },
  // base58 is case-sensitive: an address has one spelling.
  normalizeAddress: (address) => address,
  explorers: { 'verus-rpc': verusRpc, insight },
  defaultExplorers: ['verus-rpc', 'insight'],
};
