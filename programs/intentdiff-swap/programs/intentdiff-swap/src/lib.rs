use anchor_lang::prelude::*;

declare_id!("447dM6Dic28gSBAZa8vGSBTwMKLSzo3BxnPmd4ixrewn");

#[program]
pub mod intentdiff_swap {
    use super::*;

    pub fn initialize_pool(
        ctx: Context<InitializePool>,
        rate_num: u64,
        rate_den: u64,
    ) -> Result<()> {
        require!(rate_num != 0 && rate_den != 0, SwapError::InvalidRate);
        ctx.accounts.pool.set_inner(PoolState {
            input_mint: ctx.accounts.input_mint.key(),
            output_mint: ctx.accounts.output_mint.key(),
            rate_num,
            rate_den,
            bump: ctx.bumps.pool,
        });
        Ok(())
    }

    // Anchor derives [104, 104, 131, 86, 161, 189, 180, 216] from global:swap_exact_in.
    pub fn swap_exact_in(
        ctx: Context<SwapExactIn>,
        amount_in: u64,
        min_amount_out: u64,
    ) -> Result<()> {
        let pool = &ctx.accounts.pool;
        let amount_out = quote(amount_in, min_amount_out, pool.rate_num, pool.rate_den)?;

        emit!(SwapExecuted {
            user: ctx.accounts.user.key(),
            recipient: ctx.accounts.recipient.key(),
            amount_in,
            min_amount_out,
            amount_out,
        });
        Ok(())
    }
}

fn quote(amount_in: u64, min_amount_out: u64, rate_num: u64, rate_den: u64) -> Result<u64> {
    require!(amount_in != 0 && min_amount_out != 0, SwapError::InvalidAmount);
    let quoted = u128::from(amount_in)
        .checked_mul(u128::from(rate_num))
        .ok_or(SwapError::CalculationOverflow)?
        .checked_div(u128::from(rate_den))
        .ok_or(SwapError::InvalidRate)?;
    let amount_out = u64::try_from(quoted).map_err(|_| error!(SwapError::CalculationOverflow))?;
    require!(amount_out >= min_amount_out, SwapError::SlippageExceeded);
    Ok(amount_out)
}

#[derive(Accounts)]
pub struct InitializePool<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    /// CHECK: The mint address is used as a seed for the demo rate account.
    pub input_mint: UncheckedAccount<'info>,
    /// CHECK: The mint address is used as a seed for the demo rate account.
    pub output_mint: UncheckedAccount<'info>,
    #[account(
        init,
        payer = admin,
        space = 8 + PoolState::INIT_SPACE,
        seeds = [b"pool", input_mint.key().as_ref(), output_mint.key().as_ref()],
        bump
    )]
    pub pool: Account<'info, PoolState>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SwapExactIn<'info> {
    pub user: Signer<'info>,
    /// CHECK: The quote demo preserves the fixture's source role without spending tokens.
    #[account(mut)]
    pub source_token_account: UncheckedAccount<'info>,
    /// CHECK: The quote demo preserves the fixture's destination role without transferring tokens.
    #[account(mut)]
    pub destination_token_account: UncheckedAccount<'info>,
    /// CHECK: Included in the emitted quote event as provided by the signer.
    #[account(mut)]
    pub recipient: UncheckedAccount<'info>,
    #[account(
        mut,
        seeds = [b"pool", pool.input_mint.as_ref(), pool.output_mint.as_ref()],
        bump = pool.bump
    )]
    pub pool: Account<'info, PoolState>,
}

#[account]
#[derive(InitSpace)]
pub struct PoolState {
    pub input_mint: Pubkey,
    pub output_mint: Pubkey,
    pub rate_num: u64,
    pub rate_den: u64,
    pub bump: u8,
}

#[event]
pub struct SwapExecuted {
    pub user: Pubkey,
    pub recipient: Pubkey,
    pub amount_in: u64,
    pub min_amount_out: u64,
    pub amount_out: u64,
}

#[error_code]
pub enum SwapError {
    #[msg("Output amount is below minAmountOut")]
    SlippageExceeded,
    #[msg("Both swap amounts must be greater than zero")]
    InvalidAmount,
    #[msg("Swap quote exceeds u64")]
    CalculationOverflow,
    #[msg("The pool rate must have positive terms")]
    InvalidRate,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quote_enforces_the_signers_minimum() {
        assert_eq!(quote(100_000_000, 620_000_000, 25, 4).unwrap(), 625_000_000);
        assert!(quote(100_000_000, 700_000_000, 25, 4).is_err());
    }

    #[test]
    fn quote_checks_output_bounds() {
        assert!(quote(u64::MAX, 1, 2, 1).is_err());
        assert!(quote(1, 1, 1, 0).is_err());
        assert!(quote(1, 0, 1, 1).is_err());
    }
}
