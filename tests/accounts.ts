import { PublicKey } from "@solana/web3.js";
import { MagicUser } from "../target/types/magic_user";
import { Program } from "@coral-xyz/anchor";

export async function fetchUserAcc(
  program: Program<MagicUser>,
  userPda: PublicKey
) {
  return await program.account.user.fetchNullable(userPda);
}
