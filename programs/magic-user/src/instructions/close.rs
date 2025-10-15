use anchor_lang::prelude::*;

use crate::{state::User, USER_SEED};

#[derive(Accounts)]
pub struct Close<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        mut,
        close = authority,
        seeds = [USER_SEED, authority.key().as_ref()],
        bump = user.bump,
    )]
    pub user: Box<Account<'info, User>>,
    pub system_program: Program<'info, System>,
}

impl<'info> Close<'info> {
    pub fn handler() -> Result<()> {
        Ok(())
    }
}
