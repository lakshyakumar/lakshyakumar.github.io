---
title: "Taming the Ethereum Jungle: Wallact Makes Smart Contracts Your Plaything"
description: "Introducing Wallact, a small TypeScript library that makes talking to Ethereum smart contracts less painful."
date: 2024-06-08
tags: ["TypeScript", "Ethereum", "Open Source"]
medium: https://medium.com/@lklsquare/taming-the-ethereum-jungle-wallact-makes-smart-contracts-your-plaything-439d87510d4e
---

![](https://cdn-images-1.medium.com/max/1024/0*cDYC0bmeDNVrlEjK)
*Photo by [Paul Esch-Laurent](https://unsplash.com/@pinjasaur?utm_source=medium&utm_medium=referral) on [Unsplash](https://unsplash.com?utm_source=medium&utm_medium=referral)*

The world of blockchain development can be a wild ride, especially when you’re wrangling smart contracts. Fear not, intrepid coders! Wallact, a swanky TypeScript library, swoops in to tame the beast, offering a smooth interface for interacting with Ethereum smart contracts.

Wallact cuts through the complexity, letting you focus on the real magic: building awesome applications. Buckle up, because we’re about to explore how Wallact simplifies your life (and your code) when it comes to interacting with smart contracts.

### Wallact: Your Smart Contract Whisperer

Wallact boasts a bag of tricks that’ll make you the envy of the developer jungle:

-   **Say Goodbye to Code Gobbledygook:** Ditch the low-level complexities! Wallact offers easy-to-use methods for both reading and writing data to smart contracts. No more deciphering cryptic web3 calls — Wallact translates them into plain English (well, almost).
-   **Juggling Contracts Like a Pro:** Need to chat with multiple contracts or manage different entities within your app? Wallact’s got your back. It lets you manage various contract instances through a single interface, keeping your code organized and streamlined.
-   **Error Handling Like a Boss:** Unexpected errors can turn your development day into a nightmare. Wallact implements try-catch blocks, making error handling a breeze. Now you can build robust applications that can handle anything the blockchain throws their way.

### Unleashing the Power (Without the Pain)

Ready to dive into Wallact and start taming those smart contracts? Here’s what you need to get started:

-   **Node.js (version 14 or higher recommended):** Because, duh, it’s the foundation of your Node.js and TypeScript kingdom.
-   **npm (version 6 or higher recommended):** Your trusty package manager to bring Wallact into the fold.
-   **An Ethereum Wallet Funded with Some ETH:** Gotta have some gas in the tank for those transactions!
-   **Access to an Ethereum Node (via Infura, Alchemy, or similar services):** Think of it as the internet connection to the blockchain world.

Once you’ve assembled your developer arsenal, getting Wallact onboard is as easy as:

```
npm i wallact
```

### Time to Play with Your Smart Contracts

Now that Wallact is by your side, let’s see how to use it to interact with your smart contracts.

**Peeking Inside Your Smart Contract (Reading Data):**

Want to retrieve some juicy data from a smart contract function? Wallact’s readContract method is your secret weapon. Just tell it the name of the contract method you want to call and any arguments it needs, and Wallact will go fetch the data for you.

Here’s an example to show you how it’s done:

TypeScript

```
import { Wallact } from "wallact";

async function readData() {
  const contractInterface = new Wallact(
    "https://rpc-url/",
    "0xContractAddress",
    contractAbi
  );
  try {
    const data = await contractInterface.readContract("methodName", [
      "arg1",
      "arg2",
    ]);
    console.log("Contract data:", data);
  } catch (error) {
    console.error("Error reading from contract:", error);
  }
}
```

**Telling Your Smart Contract What to Do (Writing Data):**

Need to interact with your smart contract by writing data? Wallact’s writeContract method is your go-to tool. Just tell it the name of the contract method you want to call, any arguments it needs, and (optionally) the entity (contract instance) to use.

Here’s how you can write data to your smart contract:

TypeScript

```
import { Wallact } from "wallact";

async function writeData() {
  const contractInterface = new Wallact(
    "https://rpc-url/",
    "0xContractAddress",
    contractAbi,
    "0xYourPrivateKey"
  );
  try {
    const receipt = await contractInterface.writeContract("methodName", [
      "arg1",
      "arg2",
    ]);
    console.log("Transaction receipt:", receipt);
  } catch (error) {
    console.error("Error writing to contract:", error);
  }
}
```

**Bonus Level: Handling Multiple Entities**

Have multiple user accounts or entities interacting with your smart contract? Wallact’s got you covered with its addEntityWallet method. Just add additional entities with

```
import { Wallact } from "wallact";

async function writeData() {
  const contractInterface = new Wallact(
    "https://rpc-url/",
    "0xContractddress",
    contractAbi,
    "0xYourPrivateKey",
    "ownerEntity"
  );

  contractInterface.addEntityWallet("verifier", "0xVerifierPrivateKey");

  try {
    const receipt = await contractInterface.writeContract(
      "methodName",
      ["arg1", "arg2"],
      "verifier"
    );
    console.log("Transaction receipt:", receipt);
  } catch (error) {
    console.error("Error writing to contract:", error);
  }
}
```

**Built-in Conversion Magic**

Working with Ether (ETH) and Wei (the tiniest denomination of Ether) can get confusing. But fear not, Wallact has your back! It provides conversion utilities to make your life easier:

-   convertToWei(etherAmount): This handy method takes an amount in Ether and spits out its equivalent in Wei. Perfect for transactions requiring value.
-   convertToEth(weiAmount): Need to display balances in a more user-friendly format? This method takes an amount in Wei and converts it back to Ether.

Here’s a quick example to show you how these work:

```
import { Wallact } from "wallact";

const etherAmount = 1; // Example amount in Ether
const weiAmount = Wallact.convertToWei(etherAmount);
console.log(`${etherAmount} Ether is equivalent to ${weiAmount} Wei.`);

const weiAmount = BigInt("1000000000000000000"); // Example amount in Wei
const etherAmount = Wallact.convertToEth(weiAmount.toString());
console.log(`${weiAmount} Wei is equivalent to ${etherAmount} Ether.`);
```

**Creating a Deterministic Wallet**

Wallact allows you to create deterministic wallets using the createWallet function. This function generates a new wallet address based on a provided seed string. The seed string acts like a master password for your wallet, and any wallet created with the same seed will have the same address. This can be useful for generating predictable wallets for testing purposes.

Here’s an example of how to create a deterministic wallet with Wallact:

```
import { Wallact } from "wallact";

let { privateKey, address } = Wallact.createWallet("userId", "optionalRandomness");
console.log(address);
```

This code snippet creates a new wallet using the seed string “userId” and extracts the generated wallet address. The address is then logged to the console.

**Retrieving Wallet Address from Private Key**

This static method retrieves the Ethereum wallet address associated with a given private key. It utilizes the ethers.Wallet object to extract the address from the provided private key.

Here’s an example of how to use this function:

```
import { Wallact } from "wallact";
const privateKey = "YOUR_PRIVATE_KEY"; // Replace with your actual private key
const address = Wallact.getWalletAddress(privateKey);
console.log("Wallet address:", address);
```

This code snippet retrieves the address corresponding to the provided private key and logs it to the console.

**Validating Ethereum Address**

This static method validates whether a given string represents a valid Ethereum address. It leverages the ethers.isAddress function for verification.

Here’s an example of how to use this function:

```
import { Wallact } from "wallact";
const address = "0x1234567890AbCdEf1234567890AbCdEf1234567890";
if (Wallact.isValidEthereumAddress(address)) {
  console.log("Valid Ethereum address");
} else {
  console.log("Invalid Ethereum address");
}
```

This code snippet checks if the provided string is a valid Ethereum address and logs an appropriate message based on the result.

**Fetching Wallet Balance**

This asynchronous method fetches the current balance of an Ethereum wallet specified by its address. It interacts with the provider to retrieve the balance and returns the value as a number. In case of errors, it throws a new Error with a descriptive message.

Here’s an example of how to use this function:

```
import { Wallact } from "wallact";
const address = "0x1234567890AbCdEf1234567890AbCdEf1234567890";
(async () => {
  try {
    const balance = await Wallact.fetchWalletBalance(address);
    console.log("Wallet balance:", balance, "Wei");
  } catch (error) {
    console.error("Error fetching wallet balance:", error.message);
  }
})();
```

This code snippet fetches the balance of the provided address and logs it to the console in Wei (the smallest denomination of Ether).

**Fetching Latest Block Number**

This asynchronous method retrieves the latest block number from the Ethereum blockchain. It communicates with the provider to get the block number and returns the value as a number. Similar to fetchWalletBalance, it throws an Error on encountering issues.

Here’s an example of how to use this function:

```
import { Wallact } from "wallact";
(async () => {
  try {
    const blockNumber = await Wallact.fetchLatestBlock();
    console.log("Latest block number:", blockNumber);
  } catch (error) {
    console.error("Error fetching latest block number:", error.message);
  }
})();
```

This code snippet retrieves the latest block number on the Ethereum blockchain and logs it to the console.

**Getting Transaction Receipt**

This asynchronous method fetches the transaction receipt for a given transaction hash. It interacts with the provider to retrieve the receipt data and returns it as an object. An Error is thrown if the receipt cannot be fetched.

Here’s an example of how to use this function:

```
import { Wallact } from "wallact";
const txHash = "0xTRANSACTION_HASH"; // Replace with your actual transaction hash
(async () => {
  try {
    const receipt = await Wallact.getTransactionReceipt(txHash);
    console.log("Transaction receipt:", receipt);
  } catch (error) {
    console.error("Error fetching transaction receipt:", error.message);
  }
})();
```

This code snippet retrieves the receipt for a specific transaction identified by its hash and logs the receipt data to the console.

**Writing Data with Confirmation Waiting**

This asynchronous method allows writing data to a smart contract while waiting for a specified number of confirmations on the blockchain. It takes several parameters:

-   methodName: The name of the smart contract function you want to call.
-   data: An array containing the arguments to be passed to the smart contract function.
-   confirmations (Optional): The desired number of confirmations to wait for before resolving the promise (defaults to 5).
-   entity (Optional): The name of the contract instance to use for the write operation. If not provided, it attempts to use the default contract instance.

The method first determines the appropriate contract instance based on the provided entity or default settings. Then, it executes the specified smart contract function using the supplied data. After submitting the transaction, it waits for the desired number of confirmations before resolving the promise and returning the transaction hash. In case of errors, it throws a new Error with a relevant message.

Here’s an example of how to use this function:

```
import { Wallact } from "wallact";
const methodName = "transfer"; // Replace with your smart contract function name
const data = ["0xRECEIVER_ADDRESS", 100]; // Replace with recipient address and amount
(async () => {
  try {
    const txHash = await Wallact.writeContractWithConfirmations(methodName, data, 3); // Wait for 3 confirmations
    console.log("Transaction hash:", txHash);
  } catch (error) {
    console.error("Error writing to smart contract:", error.message);
  }
})();
```

This code snippet demonstrates writing data to a smart contract function named “transfer” with the provided arguments. It waits for 3 confirmations before resolving and logs the transaction hash.

By incorporating these functionalities, Wallact provides a versatile toolkit for developers to effectively manage Ethereum wallet addresses, interact with the blockchain, and interact with smart contracts in a robust manner.

### Thank you for joining us on this exploration!

To delve deeper and contribute to the ongoing development, we encourage you to star our project’s [GitHub repository](https://github.com/lakshyakumar/wallact). There, you can find valuable resources and raise Pull Requests (PRs) to address any issues or propose improvements. Let’s build a better blockchain ecosystem together!
