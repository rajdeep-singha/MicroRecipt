module aptos_receipts::data_marketplace {
    use std::string::{Self, String};
    use std::vector;
    use std::signer;
    use aptos_framework::timestamp;
    use aptos_framework::coin::{Self, Coin};
    use aptos_framework::aptos_coin::AptosCoin;
    use aptos_framework::account;
    use aptos_framework::event::{Self, EventHandle};
    use aptos_receipts::receipt_core;

    /// Advertiser profile
    struct Advertiser has key {
        company_name: String,
        contact_email: String,
        verified: bool,
        registration_timestamp: u64,
        total_purchases: u64,
        total_spent: u64,
        access_level: u8, // 1=basic, 2=premium, 3=enterprise
    }

    /// Data package for sale
    struct DataPackage has store, copy, drop {
        id: u64,
        category: String,        // "grocery", "restaurant", etc.
        region: String,          // "san_francisco", "california", "usa"
        time_period: String,     // "weekly", "monthly", "quarterly"
        insights: vector<String>, // Aggregated insights
        price: u64,              // Price in APT (octas)
        privacy_level: u8,       // 1=fully anonymous, 5=detailed
        data_points: u64,        // Number of receipts aggregated
        created_timestamp: u64,
    }

    /// Purchase record
    struct Purchase has store, copy, drop {
        id: u64,
        advertiser_address: address,
        package_id: u64,
        amount_paid: u64,
        timestamp: u64,
        access_expires: u64,
    }

    /// Marketplace state
    struct Marketplace has key {
        admin_address: address,
        next_package_id: u64,
        next_purchase_id: u64,
        available_packages: vector<DataPackage>,
        purchase_history: vector<Purchase>,
        total_revenue: u64,
        platform_fee_percentage: u64, // Percentage (e.g., 30 = 30%)
    }

    /// Aggregated market insights
    struct MarketInsights has store, copy, drop {
        category: String,
        region: String,
        avg_transaction_amount: u64,
        total_transactions: u64,
        growth_percentage: u64,
        top_merchants: vector<String>,
        spending_trends: vector<String>,
        consumer_behavior: vector<String>,
    }

    /// Events
    struct DataPurchasedEvent has drop, store {
        advertiser_address: address,
        package_id: u64,
        amount_paid: u64,
        timestamp: u64,
    }

    struct DataPackageCreatedEvent has drop, store {
        package_id: u64,
        category: String,
        region: String,
        price: u64,
        timestamp: u64,
    }

    /// Event handles
    struct MarketplaceEvents has key {
        data_purchased_events: EventHandle<DataPurchasedEvent>,
        package_created_events: EventHandle<DataPackageCreatedEvent>,
    }

    /// Errors
    const E_NOT_INITIALIZED: u64 = 1;
    const E_ALREADY_INITIALIZED: u64 = 2;
    const E_NOT_ADMIN: u64 = 3;
    const E_NOT_ADVERTISER: u64 = 4;
    const E_INSUFFICIENT_PAYMENT: u64 = 5;
    const E_PACKAGE_NOT_FOUND: u64 = 6;
    const E_ACCESS_DENIED: u64 = 7;
    const E_INVALID_PRIVACY_LEVEL: u64 = 8;

    /// Constants
    const SECONDS_PER_DAY: u64 = 86400;
    const SECONDS_PER_MONTH: u64 = 2592000; // 30 days
    const DEFAULT_PLATFORM_FEE: u64 = 30; // 30%
    const MIN_DATA_POINTS: u64 = 10; // Minimum receipts for aggregation

    /// Initialize the marketplace
    public entry fun initialize(admin: &signer) {
        let admin_addr = signer::address_of(admin);
        assert!(!exists<Marketplace>(admin_addr), E_ALREADY_INITIALIZED);

        move_to(admin, Marketplace {
            admin_address: admin_addr,
            next_package_id: 1,
            next_purchase_id: 1,
            available_packages: vector::empty<DataPackage>(),
            purchase_history: vector::empty<Purchase>(),
            total_revenue: 0,
            platform_fee_percentage: DEFAULT_PLATFORM_FEE,
        });

        move_to(admin, MarketplaceEvents {
            data_purchased_events: account::new_event_handle<DataPurchasedEvent>(admin),
            package_created_events: account::new_event_handle<DataPackageCreatedEvent>(admin),
        });
    }

    /// Register as an advertiser
    public entry fun register_advertiser(
        advertiser: &signer,
        company_name: String,
        contact_email: String
    ) {
        let advertiser_addr = signer::address_of(advertiser);
        assert!(!exists<Advertiser>(advertiser_addr), E_ALREADY_INITIALIZED);

        move_to(advertiser, Advertiser {
            company_name,
            contact_email,
            verified: false, // Admin needs to verify
            registration_timestamp: timestamp::now_seconds(),
            total_purchases: 0,
            total_spent: 0,
            access_level: 1, // Basic access
        });
    }

    /// Admin function to verify advertiser
    public entry fun verify_advertiser(
        admin: &signer,
        advertiser_addr: address,
        access_level: u8
    ) acquires Marketplace, Advertiser {
        let admin_addr = signer::address_of(admin);
        let marketplace = borrow_global<Marketplace>(@aptos_receipts);
        assert!(admin_addr == marketplace.admin_address, E_NOT_ADMIN);

        let advertiser = borrow_global_mut<Advertiser>(advertiser_addr);
        advertiser.verified = true;
        advertiser.access_level = access_level;
    }

    /// Create data package (admin only)
    public entry fun create_data_package(
        admin: &signer,
        category: String,
        region: String,
        time_period: String,
        price: u64,
        privacy_level: u8
    ) acquires Marketplace, MarketplaceEvents {
        let admin_addr = signer::address_of(admin);
        let marketplace = borrow_global_mut<Marketplace>(@aptos_receipts);
        assert!(admin_addr == marketplace.admin_address, E_NOT_ADMIN);
        assert!(privacy_level >= 1 && privacy_level <= 5, E_INVALID_PRIVACY_LEVEL);

        // Generate insights based on category and region
        let insights = generate_market_insights(category, region, time_period);
        let data_points = get_aggregated_data_points(category, region);

        let package = DataPackage {
            id: marketplace.next_package_id,
            category: copy category,
            region: copy region,
            time_period,
            insights: insights.consumer_behavior,
            price,
            privacy_level,
            data_points,
            created_timestamp: timestamp::now_seconds(),
        };

        vector::push_back(&mut marketplace.available_packages, copy package);
        marketplace.next_package_id = marketplace.next_package_id + 1;

        // Emit event
        let events = borrow_global_mut<MarketplaceEvents>(@aptos_receipts);
        event::emit_event(&mut events.package_created_events, DataPackageCreatedEvent {
            package_id: package.id,
            category,
            region,
            price,
            timestamp: timestamp::now_seconds(),
        });
    }

    /// Purchase data package
    public entry fun purchase_data_package(
        advertiser: &signer,
        package_id: u64,
        payment_amount: u64
    ) acquires Advertiser, Marketplace, MarketplaceEvents {
        let advertiser_addr = signer::address_of(advertiser);
        assert!(exists<Advertiser>(advertiser_addr), E_NOT_ADVERTISER);

        let advertiser_profile = borrow_global_mut<Advertiser>(advertiser_addr);
        assert!(advertiser_profile.verified, E_ACCESS_DENIED);

        let marketplace = borrow_global_mut<Marketplace>(@aptos_receipts);
        
        // Find package
        let package_opt = find_package_by_id(&marketplace.available_packages, package_id);
        assert!(vector::length(&package_opt) > 0, E_PACKAGE_NOT_FOUND);
        let package = *vector::borrow(&package_opt, 0);

        // Verify payment
        assert!(payment_amount >= package.price, E_INSUFFICIENT_PAYMENT);

        // Process payment
        coin::transfer<AptosCoin>(advertiser, @aptos_receipts, payment_amount);

        // Record purchase
        let purchase = Purchase {
            id: marketplace.next_purchase_id,
            advertiser_address: advertiser_addr,
            package_id,
            amount_paid: payment_amount,
            timestamp: timestamp::now_seconds(),
            access_expires: timestamp::now_seconds() + SECONDS_PER_MONTH,
        };

        vector::push_back(&mut marketplace.purchase_history, purchase);
        marketplace.next_purchase_id = marketplace.next_purchase_id + 1;
        marketplace.total_revenue = marketplace.total_revenue + payment_amount;

        // Update advertiser profile
        advertiser_profile.total_purchases = advertiser_profile.total_purchases + 1;
        advertiser_profile.total_spent = advertiser_profile.total_spent + payment_amount;

        // Emit event
        let events = borrow_global_mut<MarketplaceEvents>(@aptos_receipts);
        event::emit_event(&mut events.data_purchased_events, DataPurchasedEvent {
            advertiser_address: advertiser_addr,
            package_id,
            amount_paid: payment_amount,
            timestamp: timestamp::now_seconds(),
        });
    }

    /// Generate market insights (simplified for hackathon)
    fun generate_market_insights(
        category: String,
        region: String,
        time_period: String
    ): MarketInsights {
        // In production, this would aggregate real receipt data
        // For hackathon, we'll return mock insights
        
        let insights = if (category == string::utf8(b"grocery")) {
            vector[
                string::utf8(b"Average grocery spending increased 12% this quarter"),
                string::utf8(b"Organic food purchases up 25% in target region"),
                string::utf8(b"Weekend shopping preferred by 68% of consumers"),
            ]
        } else if (category == string::utf8(b"restaurant")) {
            vector[
                string::utf8(b"Fast-casual dining grew 18% in past month"),
                string::utf8(b"Delivery orders represent 35% of restaurant spending"),
                string::utf8(b"Average meal price: $23.50 in target region"),
            ]
        } else {
            vector[
                string::utf8(b"Consumer spending patterns show seasonal variation"),
                string::utf8(b"Price sensitivity increased in current economic climate"),
                string::utf8(b"Brand loyalty strongest in premium segments"),
            ]
        };

        MarketInsights {
            category,
            region,
            avg_transaction_amount: 2350, // $23.50
            total_transactions: 1247,
            growth_percentage: 12,
            top_merchants: vector[
                string::utf8(b"Target"),
                string::utf8(b"Walmart"),
                string::utf8(b"Starbucks"),
            ],
            spending_trends: insights,
            consumer_behavior: insights,
        }
    }

    /// Get aggregated data points count
    fun get_aggregated_data_points(category: String, region: String): u64 {
        // Mock data points for hackathon
        if (category == string::utf8(b"grocery")) {
            547
        } else if (category == string::utf8(b"restaurant")) {
            423
        } else {
            312
        }
    }

    /// Find package by ID
    fun find_package_by_id(packages: &vector<DataPackage>, id: u64): vector<DataPackage> {
        let result = vector::empty<DataPackage>();
        let len = vector::length(packages);
        let i = 0;
        
        while (i < len) {
            let package = vector::borrow(packages, i);
            if (package.id == id) {
                vector::push_back(&mut result, *package);
                break
            };
            i = i + 1;
        };
        
        result
    }

    /// Get available packages (view function)
    #[view]
    public fun get_available_packages(): vector<DataPackage> acquires Marketplace {
        if (!exists<Marketplace>(@aptos_receipts)) {
            return vector::empty<DataPackage>()
        };
        
        let marketplace = borrow_global<Marketplace>(@aptos_receipts);
        marketplace.available_packages
    }

    /// Get advertiser profile
    #[view]
    public fun get_advertiser_profile(advertiser_addr: address): (String, bool, u64, u64, u8) acquires Advertiser {
        if (!exists<Advertiser>(advertiser_addr)) {
            return (string::utf8(b""), false, 0, 0, 0)
        };
        
        let advertiser = borrow_global<Advertiser>(advertiser_addr);
        (
            advertiser.company_name,
            advertiser.verified,
            advertiser.total_purchases,
            advertiser.total_spent,
            advertiser.access_level
        )
    }

    /// Get marketplace stats
    #[view]
    public fun get_marketplace_stats(): (u64, u64, u64) acquires Marketplace {
        if (!exists<Marketplace>(@aptos_receipts)) {
            return (0, 0, 0)
        };
        
        let marketplace = borrow_global<Marketplace>(@aptos_receipts);
        (
            vector::length(&marketplace.available_packages),
            marketplace.total_revenue,
            vector::length(&marketplace.purchase_history)
        )
    }

    /// Get package details
    #[view]
    public fun get_package_details(package_id: u64): vector<DataPackage> acquires Marketplace {
        if (!exists<Marketplace>(@aptos_receipts)) {
            return vector::empty<DataPackage>()
        };
        
        let marketplace = borrow_global<Marketplace>(@aptos_receipts);
        find_package_by_id(&marketplace.available_packages, package_id)
    }

    /// Admin function to withdraw revenue
    public entry fun withdraw_revenue(
        admin: &signer,
        amount: u64
    ) acquires Marketplace {
        let admin_addr = signer::address_of(admin);
        let marketplace = borrow_global<Marketplace>(@aptos_receipts);
        assert!(admin_addr == marketplace.admin_address, E_NOT_ADMIN);
        
        coin::transfer<AptosCoin>(admin, admin_addr, amount);
    }
}