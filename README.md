# Arc StableDEX

A concentrated liquidity AMM built natively on [Arc Network](https://arc.network) — optimized for USDC/EURC stablecoin FX with sub-second finality.

## Why Arc?

| Property | Ethereum Mainnet | Arc Network |
|---|---|---|
| Finality | ~12 min (probabilistic) | Sub-second (deterministic) |
| Gas token | ETH | USDC |
| Reorg risk | Yes | No |
| Sandwich attacks | Common | Eliminated |
| Fee predictability | Variable | ~$0.01/tx |

Arc's deterministic finality directly improves AMM UX: tight slippage limits work reliably, single confirmation is safe, and no ETH is needed to interact with DeFi.

## Architecture

```
contracts/
├── core/
│   ├── StablePool.sol         # Concentrated liquidity pool
│   ├── StablePoolFactory.sol  # CREATE2 pool deployer + registry
│   └── StableRouter.sol       # User-facing swap & liquidity router
├── interfaces/
│   ├── IStablePool.sol
│   └── IStablePoolFactory.sol
├── libraries/
│   ├── SqrtPriceMath.sol      # Q64.96 fixed-point math
│   └── TickMath.sol           # Tick bitmap + per-tick state
└── mocks/
    └── MockTokens.sol         # USDC/EURC mocks for testing
```

### Key design decisions

**Concentrated liquidity** — LPs choose a tick range (price band) to deploy capital. For a USDC/EURC pool near peg, a tight range like `[-200, 200]` (~±2%) captures most volume with dramatically higher capital efficiency vs full-range AMMs.

**Stablecoin-only whitelist** — The factory only allows whitelisted stablecoins to form pools. This prevents low-quality pools from diluting liquidity and keeps the protocol focused.

**Three fee tiers**:
- `100` bps (0.01%) — highly correlated pairs (USDC/USDT)
- `500` bps (0.05%) — standard stablecoin FX (USDC/EURC) ← default
- `3000` bps (0.30%) — more volatile stablecoin pairs

**Protocol fee** — A fraction of swap fees flows to the protocol treasury (set via factory). Default: 1/5 of swap fee.

**No ETH required** — All fees, including gas on Arc, are denominated in USDC.

## Quickstart

### Prerequisites

- Node.js 18+
- An Arc testnet wallet funded with USDC (get from Arc faucet)

### Install

```bash
git clone https://github.com/your-org/arc-stablecoin-dex
cd arc-stablecoin-dex
npm install
cp .env.example .env
# Fill in .env with your private key and Arc RPC endpoint
```

### Compile

```bash
npm run compile
```

### Test

```bash
npm test
# With gas report:
REPORT_GAS=true npm test
# With coverage:
npm run test:coverage
```

### Deploy to Arc Testnet

```bash
npm run deploy:testnet
```

This will:
1. Deploy `StablePoolFactory` and `StableRouter`
2. Create a USDC/EURC pool at 0.05% fee
3. Initialize the pool at the current EURC/USDC FX rate (~1.08)
4. Save addresses to `deployments/arc-testnet.json`

### Seed initial liquidity

```bash
npx hardhat run scripts/seed-liquidity.js --network arc-testnet
```

Seeds three liquidity positions across tight, medium, and wide tick ranges to bootstrap the pool.

## Usage Examples

### Swap USDC → EURC (Solidity)

```solidity
IStableRouter router = IStableRouter(ROUTER_ADDRESS);

IERC20(USDC).approve(address(router), amountIn);

uint256 amountOut = router.exactInputSingle(
    IStableRouter.ExactInputSingleParams({
        tokenIn:           USDC,
        tokenOut:          EURC,
        fee:               500,          // 0.05%
        recipient:         msg.sender,
        deadline:          block.timestamp + 60,
        amountIn:          1000e6,       // $1,000 USDC
        amountOutMinimum:  900e6,        // min €900 EURC (10% slippage)
        sqrtPriceLimitX96: 0             // no price limit
    })
);
```

### Add liquidity (Solidity)

```solidity
IERC20(USDC).approve(address(router), amount0Desired);
IERC20(EURC).approve(address(router), amount1Desired);

(uint128 liquidity, uint256 amount0, uint256 amount1) = router.addLiquidity(
    IStableRouter.AddLiquidityParams({
        token0:         USDC,
        token1:         EURC,
        fee:            500,
        tickLower:      -200,   // ~±2% range around peg
        tickUpper:      200,
        amount0Desired: 10_000e6,
        amount1Desired: 10_000e6,
        amount0Min:     9_900e6,
        amount1Min:     9_900e6,
        recipient:      msg.sender,
        deadline:       block.timestamp + 60
    })
);
```

### Multi-hop swap (Solidity)

```solidity
// Route: EURC → USDC → NewStable (two hops)
address[] memory path = new address[](3);
path[0] = EURC;
path[1] = USDC;
path[2] = NEW_STABLE;

uint24[] memory fees = new uint24[](2);
fees[0] = 500;
fees[1] = 3000;

uint256 out = router.exactInput(
    IStableRouter.ExactInputParams({
        path:             path,
        fees:             fees,
        recipient:        msg.sender,
        deadline:         block.timestamp + 60,
        amountIn:         5000e6,
        amountOutMinimum: 4500e6
    })
);
```

## Tick Range Guide

For USDC/EURC at ~1.08 peg:

| Strategy | tickLower | tickUpper | Range | Best for |
|---|---|---|---|---|
| Tight | -100 | 100 | ±1% | Max fee income, active management |
| Standard | -200 | 200 | ±2% | Balanced set-and-forget |
| Wide | -1000 | 1000 | ±10% | Passive LPs, downside protection |
| Full range | -887272 | 887272 | ∞ | Backstop only, low efficiency |

## Security

> ⚠️ This codebase has not been audited. Do not deploy to production without a professional security audit.

Known considerations:
- Concentrated liquidity math is adapted from Uniswap v3. The full Uniswap v3 codebase underwent multiple audits — verify equivalent coverage here.
- The factory whitelist is an admin-controlled centralization point. Consider a governance mechanism for production.
- Protocol fee collection is owner-only. Use a multisig for the factory owner in production.

## License

MIT
