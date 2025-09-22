module aptos_receipts::rcpt_token {
    use std::string;
    use std::signer;
    use aptos_framework::coin::{Self, Coin, MintCapability, BurnCapability, FreezeCapability};
    use aptos_framework::account;
    
    friend aptos_receipts::receipt_core;

    /// RCPT Token for Receipt Rewards
    struct RCPT {}

    /// Capabilities for managing RCPT token
    struct RCPTCapabilities has key {
        mint_cap: MintCapability<RCPT>,
        burn_cap: BurnCapability<RCPT>,
        freeze_cap: FreezeCapability<RCPT>,
    }

    /// Configuration for token parameters
    struct TokenConfig has key {
        decimals: u8,
        total_supply_cap: u128,
        current_supply: u128,
    }

    /// Errors
    const E_NOT_ADMIN: u64 = 1;
    const E_INSUFFICIENT_PERMISSIONS: u64 = 2;
    const E_SUPPLY_EXCEEDED: u64 = 3;

    /// Constants
    const DECIMALS: u8 = 8;
    const MAX_SUPPLY: u128 = 1000000000 * 100000000; // 1B tokens with 8 decimals

    /// Initialize the RCPT token
    fun init_module(admin: &signer) {
        let admin_addr = signer::address_of(admin);
        
        // Initialize the coin
        let (burn_cap, freeze_cap, mint_cap) = coin::initialize<RCPT>(
            admin,
            string::utf8(b"Receipt Token"),
            string::utf8(b"RCPT"),
            DECIMALS,
            true, // monitor_supply
        );

        // Store capabilities
        move_to(admin, RCPTCapabilities {
            mint_cap,
            burn_cap,
            freeze_cap,
        });

        // Store token configuration
        move_to(admin, TokenConfig {
            decimals: DECIMALS,
            total_supply_cap: MAX_SUPPLY,
            current_supply: 0,
        });

        // Register admin for RCPT
        coin::register<RCPT>(admin);
    }

    /// Mint RCPT tokens (only by admin)
    public entry fun mint_tokens(
        admin: &signer, 
        to: address, 
        amount: u64
    ) acquires RCPTCapabilities, TokenConfig {
        let admin_addr = signer::address_of(admin);
        assert!(exists<RCPTCapabilities>(admin_addr), E_NOT_ADMIN);
        
        let config = borrow_global_mut<TokenConfig>(admin_addr);
        let new_supply = config.current_supply + (amount as u128);
        assert!(new_supply <= config.total_supply_cap, E_SUPPLY_EXCEEDED);
        
        let caps = borrow_global<RCPTCapabilities>(admin_addr);
        let coins = coin::mint<RCPT>(amount, &caps.mint_cap);
        coin::deposit(to, coins);
        config.current_supply = new_supply;
    }

    /// Burn RCPT tokens
    public entry fun burn_tokens(
        admin: &signer,
        amount: u64
    ) acquires RCPTCapabilities, TokenConfig {
        let admin_addr = signer::address_of(admin);
        assert!(exists<RCPTCapabilities>(admin_addr), E_NOT_ADMIN);
        
        let caps = borrow_global<RCPTCapabilities>(admin_addr);
        let coins = coin::withdraw<RCPT>(admin, amount);
        coin::burn(coins, &caps.burn_cap);
        
        let config = borrow_global_mut<TokenConfig>(admin_addr);
        config.current_supply = config.current_supply - (amount as u128);
    }

    /// Register account for RCPT token
    public entry fun register_account(account: &signer) {
        coin::register<RCPT>(account);
    }

    /// Get token balance
    #[view]
    public fun get_balance(account: address): u64 {
        coin::balance<RCPT>(account)
    }

    /// Get token info
    #[view]
    public fun get_token_info(): (string::String, string::String, u8) {
        (string::utf8(b"Receipt Token"), string::utf8(b"RCPT"), DECIMALS)
    }

    /// Get current supply
    #[view]
    public fun get_current_supply(admin_addr: address): u128 acquires TokenConfig {
        if (exists<TokenConfig>(admin_addr)) {
            borrow_global<TokenConfig>(admin_addr).current_supply
        } else {
            0
        }
    }

    /// Transfer tokens between accounts
    public entry fun transfer(
        from: &signer,
        to: address,
        amount: u64
    ) {
        coin::transfer<RCPT>(from, to, amount);
    }

    /// Internal function to mint rewards (called by other modules)
    public(friend) fun mint_rewards(
        admin_addr: address,
        to: address,
        amount: u64
    ): Coin<RCPT> acquires RCPTCapabilities, TokenConfig {
        assert!(exists<RCPTCapabilities>(admin_addr), E_NOT_ADMIN);
        
        let config = borrow_global_mut<TokenConfig>(admin_addr);
        let new_supply = config.current_supply + (amount as u128);
        assert!(new_supply <= config.total_supply_cap, E_SUPPLY_EXCEEDED);
        
        let caps = borrow_global<RCPTCapabilities>(admin_addr);
        let coins = coin::mint<RCPT>(amount, &caps.mint_cap);
        
        config.current_supply = new_supply;
        coins
    }
}