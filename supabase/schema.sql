-- =============================================================================
-- SkinETH – PostgreSQL Schema (Supabase)
-- CS2 skin marketplace on the Ethereum network
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- ENUMS
-- =============================================================================

CREATE TYPE wear_condition AS ENUM (
    'Factory New',
    'Minimal Wear',
    'Field-Tested',
    'Well-Worn',
    'Battle-Scarred'
);

CREATE TYPE skin_rarity AS ENUM (
    'consumer',
    'industrial',
    'mil-spec',
    'restricted',
    'classified',
    'covert',
    'contraband'
);

CREATE TYPE listing_status AS ENUM (
    'active',       -- on-chain listing is live
    'sold',         -- sale completed
    'cancelled',    -- seller cancelled
    'disputed',     -- dispute raised
    'expired'       -- listing expired
);

CREATE TYPE offer_status AS ENUM (
    'pending',
    'accepted',
    'rejected',
    'cancelled',
    'expired'
);

CREATE TYPE escrow_status AS ENUM (
    'awaiting_deposit',        -- waiting for ETH to be locked
    'deposit_confirmed',       -- ETH locked in smart contract
    'trade_offer_sent',        -- Steam trade offer sent to buyer
    'trade_confirmed',         -- Steam item transfer confirmed
    'releasing_funds',         -- contract releasing ETH to seller
    'completed',               -- full cycle done
    'disputed',
    'refunded'
);

CREATE TYPE tx_status AS ENUM (
    'pending',
    'confirmed',
    'failed'
);

CREATE TYPE notification_type AS ENUM (
    'offer_received',
    'offer_accepted',
    'offer_rejected',
    'sale_completed',
    'trade_offer_sent',
    'trade_confirmed',
    'dispute_opened',
    'dispute_resolved',
    'listing_expired'
);

CREATE TYPE dispute_status AS ENUM (
    'open',
    'under_review',
    'resolved_buyer',
    'resolved_seller',
    'escalated'
);

-- =============================================================================
-- UTILITY: auto-update updated_at
-- =============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 1. USERS
-- Extends Supabase auth.users – one row per authenticated user.
-- =============================================================================

CREATE TABLE users (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address   VARCHAR(42)  UNIQUE,              -- added later when user connects wallet
    steam_id         VARCHAR(32)  UNIQUE,            -- Steam64 ID
    username         VARCHAR(100),
    avatar_url       TEXT,
    bio              TEXT,
    -- Reputation: updated via triggers on completed transactions
    total_sales      INT          NOT NULL DEFAULT 0,
    total_purchases  INT          NOT NULL DEFAULT 0,
    positive_ratings INT          NOT NULL DEFAULT 0,
    negative_ratings INT          NOT NULL DEFAULT 0,
    is_banned        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    last_login       TIMESTAMPTZ
);

-- =============================================================================
-- 2. SKIN ITEMS
-- One row per unique CS2 item instance (identified by Steam asset_id).
-- Normalises skin metadata out of listings so it can be reused across
-- listings, inventory views, and history.
-- =============================================================================

CREATE TABLE skin_items (
    id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Steam identifiers
    steam_asset_id    VARCHAR(50)   UNIQUE NOT NULL,
    steam_class_id    VARCHAR(50),
    steam_instance_id VARCHAR(50),
    market_hash_name  TEXT,           -- e.g. "StatTrak™ AWP | Asiimov (Field-Tested)"
    -- Display fields
    name              VARCHAR(200)  NOT NULL,   -- e.g. "Asiimov"
    weapon            VARCHAR(100)  NOT NULL,   -- e.g. "AWP"
    image_url         TEXT,
    inspect_link      TEXT,
    -- CS2-specific attributes
    wear              wear_condition,
    float_value       FLOAT CHECK (float_value BETWEEN 0 AND 1),
    rarity            skin_rarity,
    stattrak          BOOLEAN       NOT NULL DEFAULT FALSE,
    souvenir          BOOLEAN       NOT NULL DEFAULT FALSE,
    paint_seed        INT,            -- pattern index (0–1000), key for Case Hardened, etc.
    paint_index       INT,
    -- Ownership
    owner_wallet      VARCHAR(42),    -- current holder's wallet
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_skin_items_updated_at
BEFORE UPDATE ON skin_items
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- 3. STICKERS
-- Reference table of CS2 stickers.
-- =============================================================================

CREATE TABLE stickers (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name         VARCHAR(200) NOT NULL,
    image_url    TEXT,
    rarity       VARCHAR(30),   -- e.g. "High Grade", "Remarkable", "Exotic", "Contraband"
    tournament   VARCHAR(100),  -- e.g. "ESL One Cologne 2014"
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Stickers applied to a specific skin item (up to 5 slots: 0–4)
CREATE TABLE skin_item_stickers (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    skin_item_id UUID         NOT NULL REFERENCES skin_items(id) ON DELETE CASCADE,
    sticker_id   UUID         NOT NULL REFERENCES stickers(id),
    slot         SMALLINT     NOT NULL CHECK (slot BETWEEN 0 AND 4),
    wear         FLOAT        CHECK (wear BETWEEN 0 AND 1),  -- sticker scrape level
    UNIQUE (skin_item_id, slot)
);

-- =============================================================================
-- 4. LISTINGS
-- One row per on-chain listing event.
-- id matches the smart contract's listingId.
-- =============================================================================

CREATE TABLE listings (
    id              BIGINT       PRIMARY KEY,  -- mirrors on-chain listingId
    skin_item_id    UUID         NOT NULL REFERENCES skin_items(id),
    seller_wallet   VARCHAR(42)  NOT NULL,
    -- Pricing (ETH, stored with full 18-decimal precision for Wei calculations)
    price           NUMERIC(38,18) NOT NULL CHECK (price > 0),
    payment_token   VARCHAR(42),  -- NULL = native ETH; else ERC-20 token address
    -- Status
    status          listing_status NOT NULL DEFAULT 'active',
    -- On-chain metadata
    tx_hash         VARCHAR(66),   -- creation transaction
    block_number    BIGINT,
    -- Timestamps
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ   -- optional listing expiry
);

CREATE TRIGGER trg_listings_updated_at
BEFORE UPDATE ON listings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- 5. OFFERS
-- Buyers can submit offers on active listings.
-- =============================================================================

CREATE TABLE offers (
    id             BIGINT       PRIMARY KEY,  -- mirrors on-chain offerId if applicable
    listing_id     BIGINT       NOT NULL REFERENCES listings(id),
    buyer_wallet   VARCHAR(42)  NOT NULL,
    offer_amount   NUMERIC(38,18) NOT NULL CHECK (offer_amount > 0),
    status         offer_status NOT NULL DEFAULT 'pending',
    tx_hash        VARCHAR(66),
    expires_at     TIMESTAMPTZ,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_offers_updated_at
BEFORE UPDATE ON offers
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- 6. ESCROWS
-- Tracks the off-chain Steam delivery portion of each trade.
-- Lifecycle: buyer locks ETH on-chain → seller sends Steam trade offer →
--           buyer confirms receipt → ETH released to seller.
-- =============================================================================

CREATE TABLE escrows (
    listing_id              BIGINT       PRIMARY KEY REFERENCES listings(id),
    buyer_wallet            VARCHAR(42)  NOT NULL,
    seller_wallet           VARCHAR(42)  NOT NULL,
    status                  escrow_status NOT NULL DEFAULT 'awaiting_deposit',
    -- Steam trade lifecycle
    steam_trade_offer_id    VARCHAR(100),
    steam_trade_offer_url   TEXT,
    -- State flags
    deposit_confirmed       BOOLEAN      NOT NULL DEFAULT FALSE,
    trade_offer_sent        BOOLEAN      NOT NULL DEFAULT FALSE,
    transfer_confirmed      BOOLEAN      NOT NULL DEFAULT FALSE,
    funds_released          BOOLEAN      NOT NULL DEFAULT FALSE,
    -- Timestamps for each stage
    deposit_confirmed_at    TIMESTAMPTZ,
    trade_offer_sent_at     TIMESTAMPTZ,
    transfer_confirmed_at   TIMESTAMPTZ,
    completed_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_escrows_updated_at
BEFORE UPDATE ON escrows
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- 7. TRANSACTIONS
-- Immutable record of every on-chain payment event.
-- =============================================================================

CREATE TABLE transactions (
    id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id     BIGINT       NOT NULL REFERENCES listings(id),
    buyer_wallet   VARCHAR(42)  NOT NULL,
    seller_wallet  VARCHAR(42)  NOT NULL,
    amount         NUMERIC(38,18) NOT NULL,   -- gross sale price
    fee            NUMERIC(38,18) NOT NULL DEFAULT 0,  -- platform fee
    net_amount     NUMERIC(38,18) GENERATED ALWAYS AS (amount - fee) STORED,
    payment_token  VARCHAR(42),  -- NULL = ETH
    tx_hash        VARCHAR(66)  NOT NULL UNIQUE,
    block_number   BIGINT,
    status         tx_status    NOT NULL DEFAULT 'pending',
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 8. DISPUTES
-- Raised when a trade goes wrong (item not received, wrong item, etc.)
-- =============================================================================

CREATE TABLE disputes (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id      BIGINT        NOT NULL REFERENCES listings(id),
    raised_by       VARCHAR(42)   NOT NULL,  -- wallet address of claimant
    reason          TEXT          NOT NULL,
    evidence_urls   TEXT[],                  -- screenshots, links
    status          dispute_status NOT NULL DEFAULT 'open',
    resolution_note TEXT,
    resolved_by     VARCHAR(42),             -- admin wallet
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_disputes_updated_at
BEFORE UPDATE ON disputes
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =============================================================================
-- 9. RATINGS
-- Post-trade reputation scores. One rating per completed transaction, per direction.
-- =============================================================================

CREATE TABLE ratings (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID        NOT NULL REFERENCES transactions(id),
    rater_wallet   VARCHAR(42) NOT NULL,
    rated_wallet   VARCHAR(42) NOT NULL,
    score          SMALLINT    NOT NULL CHECK (score IN (1, -1)),  -- +1 positive / -1 negative
    comment        TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (transaction_id, rater_wallet)
);

-- =============================================================================
-- 10. NOTIFICATIONS
-- In-app notifications for users (read by wallet address).
-- =============================================================================

CREATE TABLE notifications (
    id           UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet       VARCHAR(42)       NOT NULL,
    type         notification_type NOT NULL,
    payload      JSONB,            -- flexible per-type data (listing_id, amount, etc.)
    is_read      BOOLEAN           NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- INDEXES
-- =============================================================================

-- Users
CREATE INDEX idx_users_wallet       ON users(wallet_address);
CREATE INDEX idx_users_steam        ON users(steam_id);

-- Skin items
CREATE INDEX idx_skin_items_asset   ON skin_items(steam_asset_id);
CREATE INDEX idx_skin_items_owner   ON skin_items(owner_wallet);
CREATE INDEX idx_skin_items_weapon  ON skin_items(weapon);
CREATE INDEX idx_skin_items_rarity  ON skin_items(rarity);
CREATE INDEX idx_skin_items_wear    ON skin_items(wear);
CREATE INDEX idx_skin_items_float   ON skin_items(float_value);

-- Listings
CREATE INDEX idx_listings_seller    ON listings(seller_wallet);
CREATE INDEX idx_listings_status    ON listings(status);
CREATE INDEX idx_listings_price     ON listings(price);
CREATE INDEX idx_listings_item      ON listings(skin_item_id);
CREATE INDEX idx_listings_created   ON listings(created_at DESC);

-- Offers
CREATE INDEX idx_offers_listing     ON offers(listing_id);
CREATE INDEX idx_offers_buyer       ON offers(buyer_wallet);
CREATE INDEX idx_offers_status      ON offers(status);

-- Escrows
CREATE INDEX idx_escrows_buyer      ON escrows(buyer_wallet);
CREATE INDEX idx_escrows_seller     ON escrows(seller_wallet);
CREATE INDEX idx_escrows_status     ON escrows(status);

-- Transactions
CREATE INDEX idx_transactions_listing  ON transactions(listing_id);
CREATE INDEX idx_transactions_buyer    ON transactions(buyer_wallet);
CREATE INDEX idx_transactions_seller   ON transactions(seller_wallet);
CREATE INDEX idx_transactions_hash     ON transactions(tx_hash);

-- Disputes
CREATE INDEX idx_disputes_listing   ON disputes(listing_id);
CREATE INDEX idx_disputes_status    ON disputes(status);

-- Notifications
CREATE INDEX idx_notifications_wallet  ON notifications(wallet);
CREATE INDEX idx_notifications_unread  ON notifications(wallet) WHERE is_read = FALSE;

-- =============================================================================
-- VIEWS
-- =============================================================================

-- Active marketplace listings with full skin metadata
CREATE VIEW active_listings_view AS
SELECT
    l.id              AS listing_id,
    l.price,
    l.payment_token,
    l.created_at      AS listed_at,
    l.expires_at,
    s.id              AS skin_item_id,
    s.steam_asset_id,
    s.market_hash_name,
    s.name,
    s.weapon,
    s.image_url,
    s.inspect_link,
    s.wear,
    s.float_value,
    s.rarity,
    s.stattrak,
    s.souvenir,
    s.paint_seed,
    l.seller_wallet,
    u.username        AS seller_username,
    u.avatar_url      AS seller_avatar,
    u.positive_ratings AS seller_positive,
    u.negative_ratings AS seller_negative,
    u.total_sales     AS seller_total_sales
FROM listings l
JOIN skin_items s ON s.id = l.skin_item_id
LEFT JOIN users u ON u.wallet_address = l.seller_wallet
WHERE l.status = 'active'
  AND (l.expires_at IS NULL OR l.expires_at > NOW());

-- User trade history (buyer or seller)
CREATE VIEW trade_history_view AS
SELECT
    t.id              AS transaction_id,
    t.listing_id,
    t.tx_hash,
    t.amount,
    t.fee,
    t.net_amount,
    t.status,
    t.created_at,
    t.buyer_wallet,
    t.seller_wallet,
    s.name            AS skin_name,
    s.weapon,
    s.image_url,
    s.wear,
    s.float_value,
    s.rarity,
    s.stattrak
FROM transactions t
JOIN listings l ON l.id = t.listing_id
JOIN skin_items s ON s.id = l.skin_item_id;
