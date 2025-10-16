import { PublicKey } from "@solana/web3.js";
import idl from "../target/idl/magic_user.json";

export const MAGIC_USER_PROGRAM_ID = new PublicKey(idl.address);
