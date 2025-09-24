import { Aptos, AptosConfig, Network } from "@aptos-labs/ts-sdk";

export const MODULE_ADDRESS = "0x3894481b4dab10b691e954de7836b39fab6ea587861a613792aabd2f21008747";

export const aptos = new Aptos(new AptosConfig({ network: Network.DEVNET }));

export const CONTRACT_FUNCTIONS = {
  // Receipt Core Functions
  REGISTER_USER: `${MODULE_ADDRESS}::receipt_core::register_user`,
  SUBMIT_RECEIPT: `${MODULE_ADDRESS}::receipt_core::submit_receipt`,
  GET_USER_PROFILE: `${MODULE_ADDRESS}::receipt_core::get_user_profile`,
  GET_USER_RECEIPTS: `${MODULE_ADDRESS}::receipt_core::get_user_receipts`,
  GET_SYSTEM_STATS: `${MODULE_ADDRESS}::receipt_core::get_system_stats`,
  GET_CATEGORY_STATS: `${MODULE_ADDRESS}::receipt_core::get_category_stats`,
  
  // RCPT Token Functions
  GET_TOKEN_INFO: `${MODULE_ADDRESS}::rcpt_token::get_token_info`,
  GET_CURRENT_SUPPLY: `${MODULE_ADDRESS}::rcpt_token::get_current_supply`,
  GET_BALANCE: `${MODULE_ADDRESS}::rcpt_token::balance`,
  
  // Data Marketplace Functions
  GET_MARKETPLACE_STATS: `${MODULE_ADDRESS}::data_marketplace::get_marketplace_stats`,
  GET_AVAILABLE_PACKAGES: `${MODULE_ADDRESS}::data_marketplace::get_available_packages`,
  GET_ADVERTISER_PROFILE: `${MODULE_ADDRESS}::data_marketplace::get_advertiser_profile`,
  REGISTER_ADVERTISER: `${MODULE_ADDRESS}::data_marketplace::register_advertiser`,
  PURCHASE_DATA_PACKAGE: `${MODULE_ADDRESS}::data_marketplace::purchase_data_package`,
  CREATE_DATA_PACKAGE: `${MODULE_ADDRESS}::data_marketplace::create_data_package`,
  GET_PACKAGE_DETAILS: `${MODULE_ADDRESS}::data_marketplace::get_package_details`,
};

export interface UserProfile {
  total_receipts: string;
  total_spent: string;
  total_rewards_earned: string;
  streak_count: string;
  registration_timestamp: string;
}

export interface Receipt {
  id: string;
  user_address: string;
  merchant_name: string;
  amount: string;
  category: string;
  location: string;
  timestamp: string;
  verified: boolean;
  reward_amount: string;
  data_hash: string;
}

export interface SystemStats {
  total_receipts: string;
  total_rewards_distributed: string;
  total_users: string;
}

export interface CategoryStats {
  grocery: string;
  restaurant: string;
  gas: string;
  retail: string;
  entertainment: string;
  other: string;
}

// Helper function to format amounts from smart contract (removes decimals)
export function formatAmount(amount: string): number {
  if (!amount || amount === "0" || amount === "") return 0;
  const parsed = parseInt(amount);
  return isNaN(parsed) ? 0 : parsed / 100; // Convert from cents to dollars
}

// Helper function to format RCPT tokens (8 decimals)
export function formatRCPT(amount: string): number {
  if (!amount || amount === "0" || amount === "") return 0;
  const parsed = parseInt(amount);
  return isNaN(parsed) ? 0 : parsed / 100000000; // Convert from 8 decimal places
}

// Helper function to create data hash for receipts
export function createReceiptHash(merchantName: string, amount: number, timestamp: number): Uint8Array {
  const data = `${merchantName}-${amount}-${timestamp}`;
  const encoder = new TextEncoder();
  const encoded = encoder.encode(data);
  
  // Simple hash function (in production, use proper crypto hash)
  const hash = new Uint8Array(16);
  for (let i = 0; i < encoded.length; i++) {
    hash[i % 16] ^= encoded[i];
  }
  return hash;
}