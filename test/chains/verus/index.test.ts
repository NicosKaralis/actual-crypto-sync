import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { verus } from '../../../src/chains/verus/index.ts';
import { BTC_P2PKH_WALLET, TRON_WALLET, VRSC_I_WALLET, VRSC_R_WALLET } from '../../fakes.ts';

/** The address with the character at `index` replaced by `char`. */
function swap(address: string, index: number, char: string): string {
  return address.slice(0, index) + char + address.slice(index + 1);
}

describe('verus', () => {
  test('VRSC is native, and it has no tokens', () => {
    assert.equal(verus.id, 'verus');
    assert.equal(verus.nativeSymbol, 'VRSC');
    assert.equal(verus.supportsTokens, false);
    assert.deepEqual(Object.keys(verus.explorers), ['verus-rpc', 'insight']);
    assert.deepEqual(verus.defaultExplorers, ['verus-rpc', 'insight']);
  });

  test('accepts R and i addresses', () => {
    assert.equal(verus.isValidAddress(VRSC_R_WALLET), true);
    assert.equal(verus.isValidAddress(VRSC_I_WALLET), true);
  });

  test('rejects a bad base58check checksum', () => {
    assert.equal(verus.isValidAddress(swap(VRSC_R_WALLET, 20, 'Q')), false);
    assert.equal(verus.isValidAddress(swap(VRSC_I_WALLET, 10, 'z')), false);
  });

  test('rejects the base58check addresses of other chains', () => {
    for (const address of [BTC_P2PKH_WALLET, TRON_WALLET]) {
      assert.equal(verus.isValidAddress(address), false, address);
    }
  });

  test('rejects shielded addresses, VerusID names and other text', () => {
    for (const address of [
      'zs1dycegwse0x67qvy2fksukcng3ekkgvly2qwjckj8fxraam33xu2y5jyh3yva0e4ywec9quedcud',
      'Verus@',
      VRSC_R_WALLET.toLowerCase(),
      ` ${VRSC_R_WALLET}`,
      '',
    ]) {
      assert.equal(verus.isValidAddress(address), false, address);
    }
  });

  test('keeps the spelling, as base58 is case-sensitive', () => {
    assert.equal(verus.normalizeAddress(VRSC_R_WALLET), VRSC_R_WALLET);
  });
});
