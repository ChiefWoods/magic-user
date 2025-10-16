use anchor_lang::prelude::*;

#[error_code]
pub enum MagicUserError {
    #[msg("Invalid queue address")]
    InvalidQueue,
}
