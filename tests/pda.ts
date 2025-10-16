import { PublicKey } from "@solana/web3.js";
import { MAGIC_USER_PROGRAM_ID } from "./constants";

export function getUserPda(authority: PublicKey) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("user"), authority.toBuffer()],
    MAGIC_USER_PROGRAM_ID
  )[0];
}
