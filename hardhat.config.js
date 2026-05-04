require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },

  networks: {
    hardhat: {
      chainId: 31337,
    },

    // Arc Testnet
    "arc-testnet": {
      url: process.env.ARC_TESTNET_RPC || "https://rpc.testnet.arc.network",
      chainId: parseInt(process.env.ARC_TESTNET_CHAIN_ID || "1234"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: "auto", // Fees paid in USDC on Arc
    },

    // Arc Mainnet
    "arc-mainnet": {
      url: process.env.ARC_MAINNET_RPC || "https://rpc.arc.network",
      chainId: parseInt(process.env.ARC_MAINNET_CHAIN_ID || "5678"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: "auto",
    },
  },

  etherscan: {
    apiKey: {
      "arc-testnet": process.env.ARC_EXPLORER_API_KEY || "placeholder",
      "arc-mainnet": process.env.ARC_EXPLORER_API_KEY || "placeholder",
    },
    customChains: [
      {
        network: "arc-testnet",
        chainId: parseInt(process.env.ARC_TESTNET_CHAIN_ID || "1234"),
        urls: {
          apiURL: "https://explorer.testnet.arc.network/api",
          browserURL: "https://explorer.testnet.arc.network",
        },
      },
      {
        network: "arc-mainnet",
        chainId: parseInt(process.env.ARC_MAINNET_CHAIN_ID || "5678"),
        urls: {
          apiURL: "https://explorer.arc.network/api",
          browserURL: "https://explorer.arc.network",
        },
      },
    ],
  },

  gasReporter: {
    enabled: process.env.REPORT_GAS === "true",
    currency: "USD",
    token: "USDC", // Arc uses USDC for gas
  },

  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
