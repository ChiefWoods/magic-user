use anchor_lang::prelude::*;

use crate::{state::User, USER_SEED};

#[derive(Accounts)]
pub struct Update<'info> {
    pub authority: Signer<'info>,
    #[account(
        mut,
        seeds = [USER_SEED, authority.key().as_ref()],
        bump = user.bump,
    )]
    pub user: Account<'info, User>,
}

impl<'info> Update<'info> {
    pub fn handler(ctx: Context<Update>, new_data: u64) -> Result<()> {
        ctx.accounts.user.data = new_data;

        Ok(())
    }
}
