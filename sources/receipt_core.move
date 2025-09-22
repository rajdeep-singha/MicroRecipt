module aptos_receipts::receipt_core {
    use std::string::{Self, String};
    use std::vector;
    use std::signer;
    use aptos_framework::timestamp;
    use aptos_framework::account;
    use aptos_framework::coin::{Self, Coin};
    use aptos_framework::event::{Self, EventHandle};
    use aptos_receipts::rcpt_token::{Self, RCPT};

    /// Receipt data structure
    struct Receipt has store, copy, drop {
        id: u64,
        user_address: address,
        merchant_name: String,
        amount: u64,           // Amount in cents
        category: String,      // "grocery", "gas", "restaurant", etc.
        location: String,      // Location information
        timestamp: u64,
        verified: bool,
        reward_amount: u64,
        data_hash: vector<u8>, // Hash of receipt data for verification
    }

    /// User profile and statistics
    struct UserProfile has key {
        receipts: vector<Receipt>,
        total_receipts: u64,
        total_spent: u64,
        total_rewards_earned: u64,
        category_stats: CategoryStats,
        streak_count: u64,
        last_submission_day: u64,
        registration_timestamp: u64,
    }

    /// Category spending statistics
    struct CategoryStats has store, copy, drop {
        grocery: u64,
        restaurant: u64,
        gas: u64,
        retail: u64,
        entertainment: u64,
        other: u64,
    }

    /// Global receipt system state
    struct ReceiptSystem has key {
        next_receipt_id: u64,
        total_receipts: u64,
        total_rewards_distributed: u64,
        admin_address: address,
        reward_config: RewardConfig,
    }

    /// Reward configuration
    struct RewardConfig has store, copy, drop {
        base_reward: u64,              // Base reward amount (10 RCPT = 1000000000 with 8 decimals)
        daily_cap_per_user: u64,       // Max rewards per user per day
        category_multipliers: CategoryMultipliers,
        streak_bonus_percentage: u64,   // Bonus percentage for streaks
    }

    /// Category-based reward multipliers
    struct CategoryMultipliers has store, copy, drop {
        grocery: u64,      // 150 = 1.5x multiplier
        gas: u64,          // 200 = 2.0x multiplier
        restaurant: u64,   // 120 = 1.2x multiplier
        retail: u64,       // 100 = 1.0x multiplier
        entertainment: u64, // 110 = 1.1x multiplier
        other: u64,        // 100 = 1.0x multiplier
    }

    /// Events
    struct ReceiptSubmittedEvent has drop, store {
        receipt_id: u64,
        user_address: address,
        merchant: String,
        amount: u64,
        category: String,
        reward_amount: u64,
        timestamp: u64,
    }

    struct RewardClaimedEvent has drop, store {
        user_address: address,
        amount: u64,
        timestamp: u64,
    }

    /// Event handles
    struct EventHandles has key {
        receipt_submitted_events: EventHandle<ReceiptSubmittedEvent>,
        reward_claimed_events: EventHandle<RewardClaimedEvent>,
    }

    /// Errors
    const E_NOT_INITIALIZED: u64 = 1;
    const E_ALREADY_INITIALIZED: u64 = 2;
    const E_NOT_ADMIN: u64 = 3;
    const E_INVALID_AMOUNT: u64 = 4;
    const E_INVALID_CATEGORY: u64 = 5;
    const E_DAILY_LIMIT_EXCEEDED: u64 = 6;
    const E_USER_NOT_REGISTERED: u64 = 7;
    const E_INVALID_RECEIPT_DATA: u64 = 8;

    /// Constants
    const SECONDS_PER_DAY: u64 = 86400;
    const BASE_REWARD_AMOUNT: u64 = 1000000000; // 10 RCPT with 8 decimals
    const DAILY_CAP: u64 = 50000000000; // 500 RCPT daily cap

    /// Initialize the receipt system
    public entry fun initialize(admin: &signer) {
        let admin_addr = signer::address_of(admin);
        assert!(!exists<ReceiptSystem>(admin_addr), E_ALREADY_INITIALIZED);

        // Initialize reward configuration
        let reward_config = RewardConfig {
            base_reward: BASE_REWARD_AMOUNT,
            daily_cap_per_user: DAILY_CAP,
            category_multipliers: CategoryMultipliers {
                grocery: 150,    // 1.5x
                gas: 200,        // 2.0x
                restaurant: 120, // 1.2x
                retail: 100,     // 1.0x
                entertainment: 110, // 1.1x
                other: 100,      // 1.0x
            },
            streak_bonus_percentage: 5, // 5% bonus per streak day
        };

        // Initialize receipt system
        move_to(admin, ReceiptSystem {
            next_receipt_id: 1,
            total_receipts: 0,
            total_rewards_distributed: 0,
            admin_address: admin_addr,
            reward_config,
        });

        // Initialize event handles
        move_to(admin, EventHandles {
            receipt_submitted_events: account::new_event_handle<ReceiptSubmittedEvent>(admin),
            reward_claimed_events: account::new_event_handle<RewardClaimedEvent>(admin),
        });
    }

    /// Register a new user
    public entry fun register_user(user: &signer) {
        let user_addr = signer::address_of(user);
        assert!(!exists<UserProfile>(user_addr), E_ALREADY_INITIALIZED);

        // Register for RCPT token
        rcpt_token::register_account(user);

        // Create user profile
        move_to(user, UserProfile {
            receipts: vector::empty<Receipt>(),
            total_receipts: 0,
            total_spent: 0,
            total_rewards_earned: 0,
            category_stats: CategoryStats {
                grocery: 0,
                restaurant: 0,
                gas: 0,
                retail: 0,
                entertainment: 0,
                other: 0,
            },
            streak_count: 0,
            last_submission_day: 0,
            registration_timestamp: timestamp::now_seconds(),
        });
    }

    /// Submit a new receipt
    public entry fun submit_receipt(
        user: &signer,
        merchant_name: String,
        amount: u64,
        category: String,
        location: String,
        data_hash: vector<u8>
    ) acquires UserProfile, ReceiptSystem, EventHandles {
        let user_addr = signer::address_of(user);
        assert!(exists<UserProfile>(user_addr), E_USER_NOT_REGISTERED);
        assert!(amount > 0, E_INVALID_AMOUNT);
        assert!(vector::length(&data_hash) > 0, E_INVALID_RECEIPT_DATA);

        let current_time = timestamp::now_seconds();
        let current_day = current_time / SECONDS_PER_DAY;

        // Get system and user data
        let system = borrow_global_mut<ReceiptSystem>(@aptos_receipts);
        let user_profile = borrow_global_mut<UserProfile>(user_addr);

        // Update streak
        update_user_streak(user_profile, current_day);

        // Calculate reward
        let reward_amount = calculate_reward(
            amount,
            category,
            user_profile.streak_count,
            &system.reward_config
        );

        // Check daily limit
        let daily_rewards = get_daily_rewards(user_profile, current_day);
        assert!(daily_rewards + reward_amount <= system.reward_config.daily_cap_per_user, E_DAILY_LIMIT_EXCEEDED);

        // Create receipt
        let receipt = Receipt {
            id: system.next_receipt_id,
            user_address: user_addr,
            merchant_name,
            amount,
            category: copy category,
            location,
            timestamp: current_time,
            verified: true, // Auto-verify for hackathon demo
            reward_amount,
            data_hash,
        };

        // Update user profile
        vector::push_back(&mut user_profile.receipts, copy receipt);
        user_profile.total_receipts = user_profile.total_receipts + 1;
        user_profile.total_spent = user_profile.total_spent + amount;
        user_profile.total_rewards_earned = user_profile.total_rewards_earned + reward_amount;
        update_category_stats(&mut user_profile.category_stats, category, amount);

        // Update system state
        system.next_receipt_id = system.next_receipt_id + 1;
        system.total_receipts = system.total_receipts + 1;
        system.total_rewards_distributed = system.total_rewards_distributed + reward_amount;

        // Mint rewards to user
        let reward_coins = rcpt_token::mint_rewards(system.admin_address, user_addr, reward_amount);
        coin::deposit(user_addr, reward_coins);

        // Emit event
        let event_handles = borrow_global_mut<EventHandles>(@aptos_receipts);
        event::emit_event(&mut event_handles.receipt_submitted_events, ReceiptSubmittedEvent {
            receipt_id: receipt.id,
            user_address: user_addr,
            merchant: receipt.merchant_name,
            amount: receipt.amount,
            category: receipt.category,
            reward_amount,
            timestamp: current_time,
        });
    }

    /// Calculate reward amount based on receipt data
    fun calculate_reward(
        amount: u64,
        category: String,
        streak_count: u64,
        config: &RewardConfig
    ): u64 {
        let base_reward = config.base_reward;
        
        // Apply category multiplier
        let multiplier = get_category_multiplier(category, &config.category_multipliers);
        let category_reward = (base_reward * multiplier) / 100;
        
        // Apply streak bonus
        let streak_bonus = (category_reward * streak_count * config.streak_bonus_percentage) / 100;
        
        category_reward + streak_bonus
    }

    /// Get category multiplier
    fun get_category_multiplier(category: String, multipliers: &CategoryMultipliers): u64 {
        if (category == string::utf8(b"grocery")) {
            multipliers.grocery
        } else if (category == string::utf8(b"gas")) {
            multipliers.gas
        } else if (category == string::utf8(b"restaurant")) {
            multipliers.restaurant
        } else if (category == string::utf8(b"retail")) {
            multipliers.retail
        } else if (category == string::utf8(b"entertainment")) {
            multipliers.entertainment
        } else {
            multipliers.other
        }
    }

    /// Update user streak count
    fun update_user_streak(user_profile: &mut UserProfile, current_day: u64) {
        if (user_profile.last_submission_day == 0) {
            // First submission
            user_profile.streak_count = 1;
        } else if (current_day == user_profile.last_submission_day + 1) {
            // Consecutive day
            user_profile.streak_count = user_profile.streak_count + 1;
        } else if (current_day > user_profile.last_submission_day + 1) {
            // Streak broken
            user_profile.streak_count = 1;
        };
        // If same day, don't update streak
        
        user_profile.last_submission_day = current_day;
    }

    /// Update category statistics
    fun update_category_stats(stats: &mut CategoryStats, category: String, amount: u64) {
        if (category == string::utf8(b"grocery")) {
            stats.grocery = stats.grocery + amount;
        } else if (category == string::utf8(b"gas")) {
            stats.gas = stats.gas + amount;
        } else if (category == string::utf8(b"restaurant")) {
            stats.restaurant = stats.restaurant + amount;
        } else if (category == string::utf8(b"retail")) {
            stats.retail = stats.retail + amount;
        } else if (category == string::utf8(b"entertainment")) {
            stats.entertainment = stats.entertainment + amount;
        } else {
            stats.other = stats.other + amount;
        }
    }

    /// Get daily rewards for a user
    fun get_daily_rewards(user_profile: &UserProfile, current_day: u64): u64 {
        let daily_total = 0u64;
        let receipts = &user_profile.receipts;
        let len = vector::length(receipts);
        let i = 0;
        
        while (i < len) {
            let receipt = vector::borrow(receipts, i);
            let receipt_day = receipt.timestamp / SECONDS_PER_DAY;
            if (receipt_day == current_day) {
                daily_total = daily_total + receipt.reward_amount;
            };
            i = i + 1;
        };
        
        daily_total
    }

    /// Get user profile (view function)
    #[view]
    public fun get_user_profile(user_addr: address): (u64, u64, u64, u64, u64) acquires UserProfile {
        if (!exists<UserProfile>(user_addr)) {
            return (0, 0, 0, 0, 0)
        };
        
        let profile = borrow_global<UserProfile>(user_addr);
        (
            profile.total_receipts,
            profile.total_spent,
            profile.total_rewards_earned,
            profile.streak_count,
            profile.registration_timestamp
        )
    }

    /// Get user receipts
    #[view]
    public fun get_user_receipts(user_addr: address): vector<Receipt> acquires UserProfile {
        if (!exists<UserProfile>(user_addr)) {
            return vector::empty<Receipt>()
        };
        
        let profile = borrow_global<UserProfile>(user_addr);
        profile.receipts
    }

    /// Get system stats
    #[view]
    public fun get_system_stats(): (u64, u64, u64) acquires ReceiptSystem {
        if (!exists<ReceiptSystem>(@aptos_receipts)) {
            return (0, 0, 0)
        };
        
        let system = borrow_global<ReceiptSystem>(@aptos_receipts);
        (
            system.total_receipts,
            system.total_rewards_distributed,
            system.next_receipt_id
        )
    }

    /// Get category stats for user
    #[view]
    public fun get_category_stats(user_addr: address): CategoryStats acquires UserProfile {
        if (!exists<UserProfile>(user_addr)) {
            return CategoryStats {
                grocery: 0,
                restaurant: 0,
                gas: 0,
                retail: 0,
                entertainment: 0,
                other: 0,
            }
        };
        
        let profile = borrow_global<UserProfile>(user_addr);
        profile.category_stats
    }

    /// Admin function to update reward config
    public entry fun update_reward_config(
        admin: &signer,
        base_reward: u64,
        daily_cap: u64
    ) acquires ReceiptSystem {
        let admin_addr = signer::address_of(admin);
        let system = borrow_global_mut<ReceiptSystem>(@aptos_receipts);
        assert!(admin_addr == system.admin_address, E_NOT_ADMIN);
        
        system.reward_config.base_reward = base_reward;
        system.reward_config.daily_cap_per_user = daily_cap;
    }
}