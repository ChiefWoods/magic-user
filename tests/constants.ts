import { PublicKey } from "@solana/web3.js";
import idl from "../target/idl/magic_user.json";

export const MAGIC_USER_PROGRAM_ID = new PublicKey(idl.address);

export const DEFAULT_QUEUE = new PublicKey(
  "Cuj97ggrhhidhbu39TijNVqE74xvKJ69gDervRUXAxGh"
);
export const DEFAULT_EPHERMERAL_QUEUE = new PublicKey(
  "5hBR571xnXppuCPveTrctfTU7tJLSN94nq7kv7FRK5Tc"
);
