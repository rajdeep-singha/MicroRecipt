import { AptosWalletAdapterProvider } from "@aptos-labs/wallet-adapter-react";
import { Network } from "@aptos-labs/ts-sdk";

export const walletConfig = {
  network: Network.DEVNET,
  autoConnect: true,
};

export const NETWORK = Network.DEVNET;
export const MODULE_ADDRESS = "0x3894481b4dab10b691e954de7836b39fab6ea587861a613792aabd2f21008747";