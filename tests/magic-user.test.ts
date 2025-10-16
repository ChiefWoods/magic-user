import { AnchorProvider, BN, setProvider, Wallet } from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  DELEGATION_PROGRAM_ID,
  GetCommitmentSignature,
} from "@magicblock-labs/ephemeral-rollups-sdk";
import { MagicUser } from "../target/types/magic_user";
import { describe, expect, test } from "bun:test";
import { Connection, PublicKey } from "@solana/web3.js";
import { getUserPda } from "./pda";
import { fetchUserAcc } from "./accounts";
import { MAGIC_USER_PROGRAM_ID } from "./constants";
import idl from "../target/idl/magic_user.json";

describe("magic-user", () => {
  const provider = AnchorProvider.env();
  setProvider(provider);

  const wallet = Wallet.local();

  const providerEphemeralRollup = new AnchorProvider(
    new Connection(process.env.EPHEMERAL_PROVIDER_ENDPOINT, {
      wsEndpoint: process.env.EPHEMERAL_WS_ENDPOINT,
    }),
    wallet
  );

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

  test("delegate user to ephemeral rollup", async () => {
    let signature = await program.methods
      .delegate()
      .accounts({
        authority: wallet.publicKey,
        validator: new PublicKey(process.env.MAGICBLOCK_VALIDATOR_ID),
      })
      .rpc({ skipPreflight: true });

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

    await GetCommitmentSignature(signature, providerEphemeralRollup.connection);

    const userAcc = await fetchUserAcc(erProgram, userPda);

    expect(userAcc.data.toBuffer()).toStrictEqual(data.toBuffer());
  });

  test("commit and undelegate user from ephemeral rollup", async () => {
    let signature = await erProgram.methods
      .undelegate()
      .accounts({
        authority: providerEphemeralRollup.wallet.publicKey,
      })
      .rpc();

    await GetCommitmentSignature(signature, providerEphemeralRollup.connection);

    const userAcc = await provider.connection.getAccountInfo(userPda);

    expect(userAcc.owner).toStrictEqual(new PublicKey(MAGIC_USER_PROGRAM_ID));
  });

  test("update user on base layer ", async () => {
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
