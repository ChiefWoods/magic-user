import { AnchorProvider, BN, setProvider, Wallet } from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  ConnectionMagicRouter,
  DELEGATION_PROGRAM_ID,
  GetCommitmentSignature,
} from "@magicblock-labs/ephemeral-rollups-sdk";
import { MagicUser } from "../target/types/magic_user";
import { describe, expect, test } from "bun:test";
import { PublicKey } from "@solana/web3.js";
import { getUserPda } from "./pda";
import { fetchUserAcc } from "./accounts";
import {
  DEFAULT_EPHERMERAL_QUEUE,
  DEFAULT_QUEUE,
  MAGIC_USER_PROGRAM_ID,
} from "./constants";
import idl from "../target/idl/magic_user.json";

describe("magic-user", () => {
  const provider = AnchorProvider.env();
  setProvider(provider);

  const wallet = Wallet.local();

  const erConnection = new ConnectionMagicRouter(
    process.env.EPHEMERAL_PROVIDER_ENDPOINT,
    {
      wsEndpoint: process.env.EPHEMERAL_WS_ENDPOINT,
      commitment: "finalized",
    }
  );
  const providerEphemeralRollup = new AnchorProvider(erConnection, wallet);

  const program = new Program<MagicUser>(idl, provider);
  const erProgram = new Program<MagicUser>(idl, providerEphemeralRollup);

  const userPda = getUserPda(wallet.publicKey);

  test("initialize user", async () => {
    const signature = await program.methods
      .initialize()
      .accounts({
        authority: wallet.publicKey,
      })
      .rpc();

    await provider.connection.confirmTransaction(signature);

    const userAcc = await fetchUserAcc(program, userPda);

    expect(userAcc.authority).toStrictEqual(wallet.publicKey);
  });

  test("update user on base layer", async () => {
    const data = new BN(42);

    const signature = await program.methods
      .update(data)
      .accounts({
        authority: wallet.publicKey,
      })
      .rpc();

    await provider.connection.confirmTransaction(signature);

    const userAcc = await fetchUserAcc(program, userPda);

    expect(userAcc.data.toBuffer()).toStrictEqual(data.toBuffer());
  });

  test("update user with random data on base layer", async () => {
    let userAcc = await fetchUserAcc(program, userPda);
    const prevData = userAcc.data.toBuffer();

    const seed = 1;

    const signature = await program.methods
      .requestRandomness(seed)
      .accounts({
        authority: wallet.publicKey,
        oracleQueue: DEFAULT_QUEUE,
      })
      .rpc();

    await provider.connection.confirmTransaction(signature);

    userAcc = await fetchUserAcc(program, userPda);
    const newData = userAcc.data.toBuffer();

    expect(prevData).not.toStrictEqual(newData);
  });

  test("delegate user to ephemeral rollup", async () => {
    let signature = await program.methods
      .delegate()
      .accounts({
        authority: wallet.publicKey,
        validator: new PublicKey(process.env.MAGICBLOCK_VALIDATOR_ID),
      })
      .rpc();

    await provider.connection.confirmTransaction(signature);

    const userAcc = await provider.connection.getAccountInfo(userPda);

    expect(userAcc.owner).toStrictEqual(new PublicKey(DELEGATION_PROGRAM_ID));
  });

  test("update user and commit to ephemeral rollup", async () => {
    const data = new BN(43);

    let signature = await erProgram.methods
      .updateCommit(data)
      .accounts({
        authority: providerEphemeralRollup.wallet.publicKey,
      })
      .rpc();

    await GetCommitmentSignature(signature, erConnection);

    const userAcc = await fetchUserAcc(erProgram, userPda);

    expect(userAcc.data.toBuffer()).toStrictEqual(data.toBuffer());
  });

  test("update user with random data on ephemeral rollup", async () => {
    let userAcc = await fetchUserAcc(erProgram, userPda);
    const prevData = userAcc.data.toBuffer();

    const seed = 2;

    const signature = await erProgram.methods
      .requestRandomness(seed)
      .accounts({
        authority: providerEphemeralRollup.wallet.publicKey,
        oracleQueue: DEFAULT_EPHERMERAL_QUEUE,
      })
      .rpc();

    await GetCommitmentSignature(signature, erConnection);

    userAcc = await fetchUserAcc(erProgram, userPda);
    const newData = userAcc.data.toBuffer();

    expect(prevData).not.toStrictEqual(newData);
  });

  test("commit and undelegate user from ephemeral rollup", async () => {
    let signature = await erProgram.methods
      .undelegate()
      .accounts({
        authority: providerEphemeralRollup.wallet.publicKey,
      })
      .rpc();

    await GetCommitmentSignature(signature, erConnection);

    const userAcc = await provider.connection.getAccountInfo(userPda);

    expect(userAcc.owner).toStrictEqual(new PublicKey(MAGIC_USER_PROGRAM_ID));
  });

  test("update user on base layer", async () => {
    const data = new BN(45);

    let signature = await program.methods
      .update(data)
      .accounts({
        authority: wallet.publicKey,
      })
      .rpc();

    await provider.connection.confirmTransaction(signature);

    const userAcc = await fetchUserAcc(program, userPda);

    expect(userAcc.data.toBuffer()).toStrictEqual(data.toBuffer());
  });

  test("update user with random data on base layer", async () => {
    let userAcc = await fetchUserAcc(program, userPda);
    const prevData = userAcc.data.toBuffer();

    const seed = 3;

    const signature = await program.methods
      .requestRandomness(seed)
      .accounts({
        authority: wallet.publicKey,
        oracleQueue: DEFAULT_QUEUE,
      })
      .rpc();

    await provider.connection.confirmTransaction(signature);

    userAcc = await fetchUserAcc(program, userPda);
    const newData = userAcc.data.toBuffer();

    expect(prevData).not.toStrictEqual(newData);
  });

  test("close user account", async () => {
    const signature = await program.methods
      .close()
      .accounts({
        authority: wallet.publicKey,
      })
      .rpc();

    await provider.connection.confirmTransaction(signature);

    const userAcc = await fetchUserAcc(program, userPda);

    expect(userAcc).toBeNull();
  });
});
