import type { Chain } from '../../types.ts';
import { isValidEvmAddress, normalizeEvmAddress } from '../evm/address.ts';
import { blockscoutExplorer } from '../evm/blockscout.ts';
import { etherscanExplorer } from '../evm/etherscan.ts';
import { jsonRpcExplorer } from '../evm/jsonrpc.ts';

const CHAIN_ID = 1;

export const ethereum: Chain = {
  id: 'ethereum',
  nativeSymbol: 'ETH',
  supportsTokens: true,
  isValidAddress: isValidEvmAddress,
  normalizeAddress: normalizeEvmAddress,
  explorers: {
    'json-rpc': jsonRpcExplorer({ defaultUrl: 'https://ethereum-rpc.publicnode.com' }),
    blockscout: blockscoutExplorer({ chainId: CHAIN_ID }),
    etherscan: etherscanExplorer({ chainId: CHAIN_ID }),
  },
  // blockscout and etherscan need a key, so they're used only when listed.
  defaultExplorers: ['json-rpc'],
};
